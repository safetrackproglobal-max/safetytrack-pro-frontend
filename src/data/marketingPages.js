/**
 * Single source of truth for every marketing page that HomePage.jsx links to.
 * Pure JS (no JSX) so the sitemap script can import it too.
 *
 * Content rules used here:
 *  - Only claims that already appear on the homepage / live site.
 *  - "Aligned with" wording for standards (never "certified" or "compliant").
 *  - No performance numbers, customer counts or accuracy figures.
 * Edit text freely; the page templates render whatever is here.
 */

export const SITE_URL = 'https://www.safetrackproglobal.com';
export const BRAND = 'SafeTrack Pro Global';
export const CONTACT = {
  email: 'info@safetrackproglobal.com',
  phone: '+974 3325 1705',
  location: 'Doha, Qatar'
};


/* ============================================================
   SOLUTION PAGES   ->  /<slug>
   ============================================================ */
export const SOLUTIONS = [
  {
    slug: 'hse-project-management-software',
    name: 'HSE Project Management',
    summary: 'One command center for KPIs, workforce, training, safety analytics, and compliance.',
    title: 'HSE Project Management Software | SafeTrack Pro Global',
    description:
      'Run your whole HSE operation in one command center: KPIs, manpower, training, LTI trends, observations, accidents, and overdue compliance tracking.',
    h1: 'HSE Project Management Software for Your Whole Operation',
    lead:
      'SafeTrack Pro Global replaces scattered spreadsheets, WhatsApp groups, and disconnected tools with a single platform. Every part of your HSE operation is tracked, measured, and visualized in real time.',
    benefits: [
      {
        title: 'One live view',
        text: 'See every HSE metric across all sites, departments, and projects in a single dashboard that updates in real time.'
      },
      {
        title: 'Workforce and training in sync',
        text: 'Connect manpower deployment, personnel records, and training compliance so nobody steps on site unprepared.'
      },
      {
        title: 'Safety data that drives action',
        text: 'Track LTI trends, man-hours, observations, accidents, and injuries, then act on overdue items before they become audit findings.'
      }
    ],
    capabilities: [
      'Overview Dashboard across all sites, departments, and projects',
      'KPI cards for TRIR, LTIFR, compliance rate, training coverage, and incident frequency',
      'Manpower Distribution and Workforce Management',
      'Training & Competency tracking with expiry alerts',
      'LTI Trend and Man-Hours Analysis (TRIR, LTIFR, DART)',
      'Observations, Accidents, and Injuries with case management',
      'OSHA 300 log generation',
      'Overdue & Expiry Tracking for permits, licenses, inspections, and corrective actions'
    ],
    industries: ['construction', 'oil-and-gas', 'manufacturing', 'mining'],
    related: [
      'hse-dashboard-software',
      'workforce-management-software',
      'hse-analytics-software',
      'compliance-management-software'
    ],
    faqs: [
      {
        q: 'What is HSE project management software?',
        a: 'HSE project management software brings your health, safety and environment work into one platform. Teams manage workforce, training, incidents, observations, KPIs and compliance deadlines together, not in separate spreadsheets and chat groups.'
      },
      {
        q: 'Can SafeTrack Pro replace our spreadsheets?',
        a: 'SafeTrack Pro is designed to replace scattered spreadsheets, WhatsApp groups, and disconnected tools with a single platform for tracking manpower, training, injuries, accidents, and overdue actions.'
      }
    ]
  },
  {
    "slug": "ai-camera-monitoring",
    "name": "AI Camera Monitoring",
    "summary": "Real-time PPE, unsafe behavior, and hazard detection on your existing IP cameras.",
    "title": "AI Camera PPE Monitoring Software | SafeTrack Pro Global",
    "description": "AI camera monitoring that detects missing PPE, unsafe behavior, and hazards in real time, with instant alerts on your existing IP cameras.",
    "h1": "AI Camera Monitoring for PPE and Hazard Detection",
    "lead": "Our AI checks camera feeds and site photos for missing PPE, people at height without a harness and other hazards. It sends an alert, and a trained person checks it and acts.",
    "benefits": [
      {
        "title": "More eyes between inspections",
        "text": "Monitoring runs while a camera session is on, adding to your inspections. It does not replace them, and it can miss hazards."
      },
      {
        "title": "Instant alerts",
        "text": "Detected issues raise alerts for a trained person to check and act on."
      },
      {
        "title": "Use the cameras you have",
        "text": "AI camera monitoring works with your existing IP cameras, so there is no need to replace your current setup."
      }
    ],
    "capabilities": [
      "PPE checks: hard hats, high-visibility vests, goggles, gloves and masks",
      "Hazards such as fire, smoke, spills and unprotected work at height",
      "Phone photo site check with a fix list, an after photo and a readiness report",
      "Restricted zone and hazard area rules",
      "Works with your existing IP cameras",
      "Alerts only for problems, and results and history for review by your team"
    ],
    "industries": [
      "construction",
      "manufacturing",
      "oil-and-gas",
      "mining"
    ],
    "related": [
      "incident-reporting-software",
      "ai-risk-assessment-software",
      "hse-dashboard-software"
    ],
    "faqs": [
      {
        "q": "Does AI camera monitoring work with existing cameras?",
        "a": "Yes. It works with your existing IP cameras and sends alerts to your team when it sees a problem."
      },
      {
        "q": "What can the AI detect?",
        "a": "Missing PPE such as hard hats, vests, goggles, gloves and masks, people at height without a harness, fire, smoke, spills and other hazards, and entry into restricted zones."
      },
      {
        "q": "Can it check a photo from a phone?",
        "a": "Yes. The site check takes a phone photo, marks only the problems, and gives a fix list. An after photo shows the fix."
      },
      {
        "q": "Is it always right?",
        "a": "No AI is. It can miss hazards and can raise false alerts, so every alert goes to a person to check. We test each detector version for false alarms before it goes live."
      }
    ],
    "keywords": [
      "AI camera monitoring",
      "PPE detection software",
      "AI CCTV monitoring",
      "hard hat detection",
      "safety vest detection",
      "computer vision safety monitoring",
      "workplace safety camera software",
      "AI site safety check"
    ]
  },
  {
    "slug": "ehs-software",
    "name": "EHS Software",
    "summary": "One EHS and HSE system for incidents, permits, inspections, risk, documents, CAPA, environment and ESG.",
    "title": "EHS Software for Safety, Health & Environment | SafeTrack Pro",
    "description": "EHS software that connects incidents, permits, inspections, risk assessments, documents, CAPA, environment and ESG, with AI help and a phone app for site teams.",
    "h1": "EHS and HSE management software for the whole site",
    "lead": "SafeTrack Pro brings environment, health and safety work into one system. Report and investigate incidents, control permits and isolations, and inspect from a phone. Assess risk, keep documents under control and prove every corrective action worked. Report environmental and ESG data, with AI help that a competent person checks.",
    "benefits": [
      {
        "title": "One system, not ten spreadsheets",
        "text": "Incidents, permits, inspections, risk assessments, documents, CAPA, training, contractors and environment share the same people, sites and records."
      },
      {
        "title": "Stops unsafe work, not only records it",
        "text": "Permits are blocked by missing gas tests or isolations, Ready Check gives a fixed GO / STOP, and the Today board shows what needs action now."
      },
      {
        "title": "Ready for the auditor",
        "text": "Every change is logged, CAPAs need an effectiveness check by someone else, and the audit pack exports the records in one click."
      }
    ],
    "capabilities": [
      "Incident and near-miss reporting with investigation and root cause tools",
      "Permit to work with gas tests, isolations and SIMOPS checks",
      "Phone inspections and checklists with actions and QR equipment tags",
      "Risk assessments on a 5 x 5 matrix with an AI review",
      "Document control with e-signatures, read and acknowledge and controlled copies",
      "CAPA with effectiveness checks and an audit pack",
      "Daily AI toolbox talks and anonymous worker reporting",
      "Training matrix, contractors, site sign-in and roll call",
      "Environmental management, GHG and ESG reporting",
      "AI camera and phone photo site checks for PPE and hazards"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining",
      "manufacturing",
      "chemical",
      "maritime"
    ],
    "related": [
      "incident-reporting-software",
      "permit-to-work-software",
      "safety-inspection-software"
    ],
    "faqs": [
      {
        "q": "What is EHS software?",
        "a": "EHS (environment, health and safety) software is one system for the work a safety team does every day: incidents, permits, inspections, risk assessments, documents, corrective actions, training and environmental records."
      },
      {
        "q": "What is the difference between EHS, HSE and HSEQ software?",
        "a": "They mean the same kind of system; the letters change by region and company. HSEQ adds quality. SafeTrack Pro covers health, safety and environment, with CAPA and document control for quality work."
      },
      {
        "q": "Is there a free plan?",
        "a": "Yes. You can start on the free plan and add users and features when your team needs them."
      },
      {
        "q": "Does it work on phones on site?",
        "a": "Yes. Reporting, inspections, permits, Ready Check and site sign-in all work from a phone browser."
      }
    ],
    "keywords": [
      "EHS software",
      "HSE software",
      "HSEQ software",
      "safety management software",
      "EHS management software",
      "health and safety software",
      "HSE management system software",
      "safety management system software"
    ]
  },
  {
    "slug": "incident-reporting-software",
    "name": "Incident Reporting",
    "summary": "Report incidents and near misses from a phone, investigate with witnesses and root cause tools, and prove every fix worked.",
    "title": "Incident Reporting Software for Safety Teams | SafeTrack Pro",
    "description": "Incident reporting software for any phone: photos, witnesses, an AI investigation assistant, fishbone root cause, corrective actions and the OSHA 300 log.",
    "h1": "Incident reporting software from first report to proven fix",
    "lead": "Workers report an incident or near miss from a phone in a minute. The safety team investigates with witness statements, an investigation team, an AI assistant and a fishbone diagram, then closes it with corrective actions that someone else checks for effectiveness.",
    "benefits": [
      {
        "title": "Report in a minute",
        "text": "Photos, location, people involved and witnesses from any phone or computer. Workers without an account can raise a concern anonymously through Workplace Voice."
      },
      {
        "title": "Investigate properly",
        "text": "An AI severity suggestion with the worst credible outcome, witness statements, an investigation team, staff-only notes, an AI investigation assistant and a fishbone diagram saved with versions."
      },
      {
        "title": "Prove the fix worked",
        "text": "Corrective actions go into CAPA with a root cause, a preventive action and an effectiveness check by a different person. Repeat problems are flagged."
      }
    ],
    "capabilities": [
      "Incident and near-miss reporting from any phone or computer, with photos",
      "AI severity suggestion on every report: severity, worst credible outcome, category and serious-injury potential with its reasons; a supervisor accepts or changes it",
      "Witness statements and an investigation team with roles",
      "Discussion with @mentions and staff-only internal notes",
      "AI investigation assistant for each incident; a competent person checks its output",
      "Fishbone (Ishikawa) root cause diagram with AI suggestions and saved versions",
      "Corrective actions linked to CAPA, with 5 whys for high and critical events and an independent effectiveness check",
      "Serious injury and fatality (SIF) potential review",
      "Injury and illness cases with the OSHA 300 / 300A log and OSHA and RIDDOR reporting clocks",
      "Direct and indirect incident costs",
      "Audit log of every change, plus trends by type and location"
    ],
    "steps": [
      {
        "title": "Report",
        "text": "From any phone"
      },
      {
        "title": "Investigate",
        "text": "Witnesses, team, AI assistant"
      },
      {
        "title": "Root cause",
        "text": "Fishbone and 5 whys"
      },
      {
        "title": "Act",
        "text": "Corrective actions in CAPA"
      },
      {
        "title": "Check",
        "text": "Effectiveness by someone else"
      },
      {
        "title": "Learn",
        "text": "Repeat problems and trends"
      }
    ],
    "industries": [
      "healthcare",
      "construction",
      "education",
      "manufacturing"
    ],
    "related": [
      "ai-camera-monitoring",
      "hse-analytics-software",
      "permit-to-work-software"
    ],
    "faqs": [
      {
        "q": "What is incident reporting software?",
        "a": "Software that lets workers report incidents and near misses quickly. The safety team investigates, finds the root cause and tracks corrective actions to closure, with a record ready for audits."
      },
      {
        "q": "Can workers report incidents from a phone?",
        "a": "Yes. Incidents can be reported from any phone or computer, with photos, location, the people involved and witnesses."
      },
      {
        "q": "Can workers report a concern anonymously?",
        "a": "Yes, through Workplace Voice: a QR code or web link lets a worker report by voice, photo, video or text, anonymously, protected or named, without an account."
      },
      {
        "q": "Does it produce the OSHA 300 log?",
        "a": "Yes. Injury and illness cases build the OSHA 300 and 300A log for you. Clocks remind you of the OSHA 8 and 24 hour deadlines and the RIDDOR deadlines."
      },
      {
        "q": "Does the AI decide the root cause?",
        "a": "No. The AI suggests a severity and the worst credible outcome, and the assistant and fishbone suggestions help the team think it through. A supervisor accepts or changes the severity, and people decide the root cause and the actions."
      }
    ],
    "keywords": [
      "incident reporting software",
      "incident management software",
      "safety incident reporting software",
      "near miss reporting software",
      "incident reporting app",
      "accident reporting software",
      "incident investigation software",
      "root cause analysis software",
      "OSHA 300 log software"
    ]
  },
  {
    "slug": "permit-to-work-software",
    "name": "Permit to Work",
    "summary": "Electronic permits to work with gas tests and isolations that block unsafe starts, SIMOPS checks, approvals and a full audit trail.",
    "title": "Permit to Work Software (PTW) with Isolations | SafeTrack Pro",
    "description": "Electronic permit to work software: 12 permit types, gas tests and isolations that block unsafe starts, SIMOPS checks, approvals and a full audit trail.",
    "h1": "Permit to work software that stops unsafe work from starting",
    "lead": "Raise hot work, confined space, work at height, excavation, electrical, lifting and other permits from a phone or computer. A permit cannot go live while its gas test is missing, failed or out of date, an isolation is unverified or a conflicting job is active at the same place.",
    "benefits": [
      {
        "title": "Checks that block, not just record",
        "text": "Missing or failed gas tests, tests older than 120 minutes, unverified isolations and SIMOPS conflicts stop activation. A staff override needs a written reason, is logged and is e-mailed to supervisors."
      },
      {
        "title": "Every common permit type",
        "text": "12 standard permit types, each with its own checklist, risk assessment, attachments and a printable PDF."
      },
      {
        "title": "Approvals and close-out you can audit",
        "text": "Ordered approvals and signatures, expiry tracking and a full history. Close-out is refused while isolations are still in place unless they are handed over."
      }
    ],
    "capabilities": [
      "12 permit types: general / cold work, hot work, confined space entry, working at height, electrical, isolation and lockout / tagout, excavation and ground disturbance, lifting, line breaking, radiography, scaffolding and diving",
      "Gas tests with results and times; the permit is blocked when the last passing test is more than 120 minutes old",
      "Isolations that must be verified before work and handed over before close-out",
      "SIMOPS: a stop on one job blocks conflicting permits at the same location",
      "Bypasses with compensating measures and a planned end; management of change with a pre-start safety review",
      "Life-saving rules shown on the permit",
      "Rain and flood check for every permit: a Low, Medium or High level for its own days, and the rain controls for its type. On a High day, excavation, confined space, height, scaffold, lifting and diving work need a reason from a supervisor to start.",
      "Integrated risk assessment, approval workflow with ordered signers and a complete audit trail",
      "Expiry tracking so permits do not lapse unnoticed"
    ],
    "steps": [
      {
        "title": "Request",
        "text": "Create the work permit"
      },
      {
        "title": "Assess Risk",
        "text": "Integrated risk assessment"
      },
      {
        "title": "Approve",
        "text": "Approval workflow"
      },
      {
        "title": "Close Out",
        "text": "Full audit trail"
      }
    ],
    "industries": [
      "oil-and-gas",
      "construction",
      "mining",
      "chemical"
    ],
    "related": [
      "ai-risk-assessment-software",
      "incident-reporting-software",
      "compliance-management-software"
    ],
    "faqs": [
      {
        "q": "What is a permit to work system?",
        "a": "A permit to work (PTW) system is a formal process for authorizing and controlling high-risk work, such as maintenance in hazardous areas. It makes sure risks are assessed and precautions are agreed before work begins."
      },
      {
        "q": "What is electronic permit to work software?",
        "a": "It replaces paper permit books: permits are raised, approved, activated and closed in the software, the checks run automatically and every step is recorded for audits."
      },
      {
        "q": "Can a permit start without a gas test?",
        "a": "No. Permit types that need a gas test are blocked until a passing test less than 120 minutes old is recorded. A staff member can override only with a written reason, which is logged and e-mailed to supervisors."
      },
      {
        "q": "Which permit types are included?",
        "a": "General / cold work, hot work, confined space entry, working at height, electrical, isolation and lockout / tagout, excavation, lifting, line breaking, radiography, scaffolding and diving."
      },
      {
        "q": "Which industries use permit to work?",
        "a": "PTW is widely used in oil and gas, construction, mining, chemical, and manufacturing, wherever work can expose people to serious hazards."
      }
    ],
    "keywords": [
      "permit to work software",
      "electronic permit to work",
      "ePTW software",
      "PTW software",
      "work permit software",
      "hot work permit software",
      "confined space permit software",
      "permit to work system",
      "isolation management software",
      "SIMOPS software"
    ]
  },
  {
    "video": {
      "id": "w02bbOY6p6k",
      "title": "How to run an HSE project: sites, daily work, live alerts and analysis",
      "note": "Recorded in the live app with example data. The wind limit is set very low on purpose, to show an alert. Weather comes from a forecast service, so always measure on site."
    },
    "slug": "ai-hse-project-planner",
    "name": "AI HSE Project Planner",
    "summary": "Upload the scope of work and get an HSE plan from mobilisation to close-out, PPE quantities and every project document.",
    "title": "AI HSE Project Planner: Plan, PPE & RAMS | SafeTrack Pro",
    "description": "Upload your scope of work and get a project HSE plan with phases, risks, PPE quantities, permits, training and any document you need, ready to edit.",
    "h1": "AI HSE project planner: from the scope of work to close-out",
    "lead": "Upload the scope of work or describe the job. The planner writes the HSE plan for that project: phases, risks and controls, PPE with quantities, permits, training, emergency and environment. Then it writes the documents, and when work starts it follows the project day by day: activities, blocked work, toolbox talks, daily log with photos, reports and close-out. You can also start a plan without AI.",
    "benefits": [
      {
        "title": "Built on your scope",
        "text": "It reads the PDF, Word or Excel scope you upload, asks for the facts that are missing and marks them \"To confirm\" instead of making them up."
      },
      {
        "title": "PPE you can order from",
        "text": "Each item has its use, what to look for, who wears it and how often it is replaced. Pieces are calculated from your workers and dates, with a spare, and costed with your own prices."
      },
      {
        "title": "Any document you ask for",
        "text": "More than 35 document types, or describe your own. Edit in a Word-like editor or ask for a change, then download Word, PDF, Excel or PowerPoint."
      }
    ],
    "capabilities": [
      "Import a project you already have: PowerPoint, Word, PDF, Excel, Primavera P6, Microsoft Project (XML) and map files",
      "Scope upload: PDF, Word, PowerPoint, Excel, text, scans and pictures (up to 10 files per project)",
      "Project phases with a timeline, hold points and HSE deliverables, from mobilisation to demobilisation and close-out",
      "Risk register with scores before and after, and controls in the order of the hierarchy of controls",
      "PPE plan per activity: specification, standard to check, workers, pieces, replacement interval, quantities and budget at your prices",
      "Permits, training and competence, inspections, emergency, environment, welfare and subcontractor control",
      "Legal and other requirements listed as points to verify, never as legal advice",
      "List of the HSE documents the project needs, in the order they are needed, with ticks for what is ready",
      "HSE plan, method statement (RAMS), risk assessment, JSA, SWMS, emergency plan, lifting, confined space, hot work, traffic, waste, induction, toolbox talks and more",
      "Bid and tender HSE submissions, monthly report templates, and any other document you describe",
      "Start the project: the plan becomes a dated work list with what is due, late and blocked each day, and planned against actual progress",
      "A toolbox talk and a safety moment for each day, written from the work of that day, with attendance",
      "Daily log, and weekly and monthly reports whose figures come from your records, not from the AI",
      "Links to permits, incidents, inspections, corrective actions, lift plans and equipment, with their live state",
      "Analysis of risks, PPE, documents and site progress as bars, lines, area, donut or table, with the numbers as CSV",
      "Blocked work with its reason, owner and date; it starts again only when someone records why",
      "Permits, Ready Checks, rain and flood risk and ground movement shown on the activity they concern",
      "Project sites on the map as a point, an area or a pipeline route, each with its own working hours",
      "Live alerts up to 3 hours ahead for wind, storm, heat, rain, flood and fires near the site, matched with the permits and lift plans there",
      "Activities, photos, costs and a daily log for each site, so you see which site is late and which one is on plan",
      "A warning when planned work needs a permit and has none: on the day itself, and in the morning brief up to 3 days before",
      "A morning brief for each site: the work of the day, the best hours for lifting, what to stop and what is missing",
      "Chemicals, equipment, inspections, contractors, people and documents on the site where they belong, and danger alerts on your phone",
      "The crew on each permit, with a warning when a certificate, induction or company approval is missing or runs out",
      "An emergency plan for each site: assembly point, hospital and who to call, placed on the map or found by name",
      "Wind you measured on site counted next to the forecast, and open photo findings shown on the site",
      "Danger alerts and morning briefs in the language each person chooses, with the English text below",
      "A look back every Monday for each site: how fast alerts were answered, what came back and what to change, with one button to make it an action",
      "The next 7 days for each site: the planned permits, lifts and activities the weather may hit, and a better day for them",
      "A score for each site from your own records, with the sites that need help first on top",
      "Ready-made projects for tank farms, pipelines, buildings, roads, shutdowns, solar plants, jetties and demolition, or a copy of your own project",
      "Alerts that must be answered: without an answer in 15 minutes the next person is told, and every step is recorded",
      "Two-week look-ahead: the permits, training and PPE each activity still needs, and work that must not run together, grouped by area with the most dangerous first",
      "Links between activities: the expected end date, what pushes it, and later work moved with one button",
      "Take over an existing schedule from .xer, .xml, Excel or CSV files, with a preview before anything is saved",
      "Subcontractors with their own activities, preparations and daily log, so you see who is behind",
      "HSE cost planned against spent, by kind and by month",
      "A simple phone screen for supervisors: alerts of their site, work for today, blocked work, log and photos",
      "Preparations with status, owner and due date, and PPE stock against what the first issue needs",
      "Daily log and photos that also work without signal, on a device you choose",
      "HSE targets with results from your own records, including injury rates with the hours behind them",
      "Client requirements found in your files, compared with the plan, and marked met or not met by your team",
      "People, supervisors, equipment and PPE needed in each week and phase",
      "Close-out checklist, report from your records with two signatures, and lessons offered to your next project",
      "Read-only link for the client: you choose what it shows, such as a safety summary of each site, for how long, and can withdraw it",
      "Audit trail of every change with the person, time and reason, and every version of the plan",
      "Questions about your project answered from its own scope, plan and records",
      "Every line of the plan can be changed; documents open in a Word-like editor and keep their last 10 versions",
      "Review by a competent person you name, with role, date and plan version; a later change ends the review",
      "Files in Word, PDF, Excel, PowerPoint, CSV, web page or text, one ZIP for the whole project, or saved to document control for approval and signatures",
      "Your company name, address, registration number and logo on every file, with a switch to leave them out",
      "Plans and documents in 15 languages"
    ],
    "steps": [
      {
        "title": "Create the project",
        "text": "Name, place, dates and number of workers."
      },
      {
        "title": "Add the scope",
        "text": "Upload the files or describe the work in your own words."
      },
      {
        "title": "Get the plan",
        "text": "Phases, risks, PPE, permits, training and more, in a few minutes."
      },
      {
        "title": "Answer and adjust",
        "text": "Fill in the missing facts, change any line and set your PPE prices."
      },
      {
        "title": "Write the documents",
        "text": "Press \"Write it\" for each document the project needs, or describe another one."
      },
      {
        "title": "Review and issue",
        "text": "A competent person checks and approves; then download or send to document control."
      },
      {
        "title": "Run the project",
        "text": "Set the first working day, then follow activities, talks, the daily log and reports."
      }
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining",
      "manufacturing"
    ],
    "related": [
      "hse-project-management-software",
      "ai-hse-document-generator",
      "document-control-software"
    ],
    "note": "Everything the planner writes is a draft made with AI. A competent person must check it against the site, the law and the client rules before anyone works from it.",
    "faqs": [
      {
        "q": "Which AI writes the plan?",
        "a": "Claude from Anthropic. When Claude is not available, a DeepSeek model through Tencent Cloud does the work. Such plans are marked AI-assisted. You can also start from a general frame or an empty plan and use no AI at all."
      },
      {
        "q": "Can I use the plan on site as it is?",
        "a": "No. It is a strong first draft. A competent person must check, complete and approve it, and missing facts are marked \"To confirm\"."
      },
      {
        "q": "How are the PPE quantities worked out?",
        "a": "Workers x pieces per person x number of issues during the project, plus the spare percentage you choose. The calculation is done by our software, not by the AI, and you can change every number."
      },
      {
        "q": "Can it follow the project after work starts?",
        "a": "Yes. Choose the first working day and the plan becomes a dated work list. You record the percent done and a short daily log, and the planner prepares the toolbox talk of the day and the weekly and monthly reports. A field you leave empty is shown as not recorded."
      },
      {
        "q": "Can my client see the project?",
        "a": "Yes, through a read-only link without an account. You choose the parts, for example the plan and the progress, and how long it works. Names, problems and incidents stay hidden unless you switch them on."
      },
      {
        "q": "Does the daily log work without internet?",
        "a": "Yes, for a project you chose to keep on that device. The log and photos wait on the device and are sent when there is signal. If a colleague saved the same day in between, you are asked before anything is replaced."
      },
      {
        "q": "Does it give prices?",
        "a": "No. It never guesses a price. Enter your supplier's prices and the PPE budget is calculated."
      },
      {
        "q": "What happens to the scope files I upload?",
        "a": "They are kept with your project until you delete them, and are sent to the AI provider to write the plan. You see a notice and accept it before first use. Check that your contract lets you share client documents."
      },
      {
        "q": "Is there a free version?",
        "a": "The planner is part of the Pro plan and higher. Our free safety tools and free document templates work without an account."
      }
    ],
    "keywords": [
      "AI HSE plan generator",
      "project HSE plan",
      "construction safety plan software",
      "RAMS generator",
      "PPE plan calculator",
      "site specific safety plan",
      "HSE plan from scope of work",
      "tender HSE submission"
    ],
    "cta": {
      "label": "Plan my project",
      "to": "/project-planner"
    }
  },
  {
    "slug": "simple-esg-report",
    "name": "Simple ESG Report for Small Companies",
    "summary": "Answer a few questions about fuel, electricity, water, waste, people and policies and get a one-page ESG summary to share.",
    "title": "Simple ESG Report for Small Companies | SafeTrack Pro",
    "description": "Make a one-page ESG report for clients and lenders: fuel, electricity, water, waste, people and policies, with the source of every figure shown.",
    "h1": "A simple ESG report for small companies",
    "lead": "A client, lender or buyer asked for your ESG figures and you have never made a report. Answer a few questions from your bills and records and download a one-page summary that says where each figure comes from.",
    "benefits": [
      {
        "title": "Starts from your bills",
        "text": "Litres of fuel, kWh of electricity, water, waste and people. No ESG knowledge needed."
      },
      {
        "title": "Honest by design",
        "text": "Every figure is marked: from your records, entered, calculated or declared. What you do not know is listed as not reported."
      },
      {
        "title": "Room to grow",
        "text": "Figures already in your GHG and ESG records are used first, and the same data can later feed the full ESG report."
      }
    ],
    "capabilities": [
      "Fuel to Scope 1 emissions with published factors, shown next to the result",
      "Electricity to Scope 2 emissions with the UK factor, or your own grid factor and its source",
      "Water used, general and hazardous waste, and the share reused or recycled",
      "Employees, share of women and training hours",
      "Injuries, near misses and hours worked taken from your safety records",
      "Seven policy questions, clearly shown as declared by you",
      "A list of what is not reported yet and the next steps",
      "One-page PDF with your company name and the year",
      "Saved per year, so next year starts from the same questions"
    ],
    "steps": [
      {
        "title": "Choose the year",
        "text": "Open ESG reporting and the simple report tab."
      },
      {
        "title": "Enter fuel and electricity",
        "text": "From fuel cards, receipts and electricity bills."
      },
      {
        "title": "Add water, waste and people",
        "text": "From bills, collection notes and your staff list."
      },
      {
        "title": "Answer the policy questions",
        "text": "Yes, being written or no."
      },
      {
        "title": "Download the page",
        "text": "Check it, then send it to your client or lender."
      }
    ],
    "industries": [
      "manufacturing",
      "construction",
      "mining"
    ],
    "related": [
      "esg-reporting-software",
      "scope-3-emissions-software",
      "environmental-management-software"
    ],
    "note": "The summary is made from what you enter and record. It is not audited or certified, and it does not replace a report required by law such as CSRD.",
    "faqs": [
      {
        "q": "Is this enough for CSRD or IFRS S2?",
        "a": "No. It is a short summary for clients, lenders and buyers. For a full report with approval, versions and ESRS tagging use our ESG reporting module."
      },
      {
        "q": "Which emission factors are used?",
        "a": "Published UK government (DESNZ) 2024 factors for fuels and UK electricity. Outside the UK you enter your grid factor and its source, because we do not guess it."
      },
      {
        "q": "What if I do not know a figure?",
        "a": "Leave it empty. The report lists it as not reported yet, which is better than a guess."
      },
      {
        "q": "Who can make the report?",
        "a": "Company accounts. The ESG tools work with your company records."
      }
    ],
    "keywords": [
      "ESG report for small business",
      "simple ESG report",
      "SME ESG reporting",
      "ESG questionnaire supplier",
      "one page ESG report",
      "first ESG report"
    ],
    "cta": {
      "label": "Make my ESG summary",
      "to": "/esg"
    }
  },
  {
    slug: 'ai-hse-document-generator',
    name: 'AI Document Generator',
    summary: 'Generate formatted SOPs, JHAs, and reports with regulatory references filled in.',
    title: 'AI HSE Document Generator (SOPs, JHAs) | SafeTrack Pro',
    description:
      'Generate formatted HSE documents such as SOPs, JHAs, and incident reports with OSHA and ISO references, approval workflows, and PDF or Word export.',
    h1: 'AI HSE Document Generator for OSHA-Aligned SOPs',
    lead:
      'Whether you need a Chemical SOP, a Construction JHA, or a Healthcare Incident Report, our AI generates fully formatted documents that match your company branding, with regulatory references filled in.',
    benefits: [
      {
        title: 'Start from a full draft',
        text: 'Skip the blank Word template. The generator builds a structured document you can edit and approve.'
      },
      {
        title: 'References filled in',
        text: 'OSHA, ISO, and industry-specific references are filled in automatically.'
      },
      {
        title: 'Approval built in',
        text: 'Documents include Prepared by, Reviewed by, and Approved by workflows.'
      }
    ],
    capabilities: [
      'SOPs, job hazard analyses (JHAs), and incident reports',
      'Auto-filled OSHA, ISO, and industry-specific references',
      'Built-in rich text editor with tables, images, and signatures',
      'One-click export to PDF or Word, or direct archive',
      'Approval workflows (Prepared by, Reviewed by, Approved by)',
      'Formatting that matches your company branding'
    ],
    industries: ['chemical', 'construction', 'healthcare', 'manufacturing'],
    related: ['document-control-software', 'ai-risk-assessment-software', 'compliance-management-software'],
    faqs: [
      {
        q: 'What types of documents can it generate?',
        a: 'Common examples include SOPs, job hazard analyses (JHAs), and incident reports for industries such as chemical, construction, and healthcare.'
      },
      {
        q: 'Are AI-generated documents ready to use as is?',
        a: 'Treat them as a strong first draft. AI-generated safety documents should be reviewed and approved by a qualified safety professional before use.'
      }
    ]
  },
  {
    "slug": "document-control-software",
    "name": "Document Control",
    "summary": "Version control, ordered e-signatures, read and acknowledge, controlled copies and QR point-of-use for every safety document.",
    "title": "Document Control Software for HSE & ISO | SafeTrack Pro",
    "description": "Document control software for HSE and ISO: version control, ordered e-signatures, read and acknowledge, controlled copies, QR point-of-use and audit trail.",
    "h1": "Document control software for safety and ISO documents",
    "lead": "Keep every procedure, permit, risk assessment and plan under control, with one current version. Use ordered approvals and e-signatures, and have people confirm they read it. A QR code at the point of use always opens the current copy.",
    "benefits": [
      {
        "title": "One current version",
        "text": "Every change, signature or stamp creates a new version, and review and expiry dates remind document owners."
      },
      {
        "title": "Approvals that hold up",
        "text": "Ordered signers (up to 10), invited client reviewers who do not use team seats, and a certificate page added on final approval."
      },
      {
        "title": "People use the right copy",
        "text": "Read and acknowledge, controlled copies, QR codes at the point of use and change requests keep the workforce on the current version."
      }
    ],
    "capabilities": [
      "Create, edit, submit, sign, download and archive in one flow",
      "Version history: every change, signature or stamp is a new version",
      "Ordered approval and e-signature (up to 10 signers) with a certificate page on final approval",
      "Invited client reviewers who review and sign without a paid seat",
      "Read and acknowledge with tracking of who has read what",
      "Controlled copies and QR codes at the point of use",
      "Change requests with review and acceptance",
      "Review and expiry dates with reminders",
      "Document intake that suggests the type from keyword rules and text recognition",
      "Search and an assistant that answers from your own documents",
      "Connections to SharePoint, OneDrive, Google Drive and Dropbox: files come in, approved documents go out",
      "Send a document for signature with DocuSign or Adobe Acrobat Sign, and get the signed copy back",
      "Attachments from Outlook or Gmail as documents, and a reporting address for Power BI, Tableau and Excel",
      "Audit log of views, downloads and changes, and webhook connectors"
    ],
    "steps": [
      {
        "title": "Create",
        "text": "From a template, upload or the AI generator"
      },
      {
        "title": "Review",
        "text": "Change requests and comments"
      },
      {
        "title": "Approve",
        "text": "Ordered e-signatures"
      },
      {
        "title": "Publish",
        "text": "Read and acknowledge"
      },
      {
        "title": "Use",
        "text": "Controlled copies and QR"
      },
      {
        "title": "Archive",
        "text": "Full version history"
      }
    ],
    "industries": [
      "healthcare",
      "maritime",
      "aviation",
      "manufacturing"
    ],
    "related": [
      "ai-hse-document-generator",
      "construction-document-control-software",
      "compliance-management-software"
    ],
    "faqs": [
      {
        "q": "What is document control in HSE?",
        "a": "Document control is how an organization creates, reviews, approves, distributes, and archives its safety documents so that people always work from the current, approved version."
      },
      {
        "q": "Can documents be signed digitally?",
        "a": "Yes. Signers sign in a set order, every signature or stamp creates a new version, and a certificate page is added when the last approval is given."
      },
      {
        "q": "Can clients or contractors sign our documents?",
        "a": "Yes. Invite client reviewers by e-mail. They review and sign without taking a paid team seat."
      },
      {
        "q": "Does it help with ISO 45001 and ISO 14001 documented information?",
        "a": "It keeps versions, approvals, distribution and records in one place, which those standards ask for. Certification itself is done by your certification body."
      },
      {
        "q": "What is a controlled copy?",
        "a": "A copy that is tracked and kept current. QR codes on posted copies open the latest approved version, so people on site do not follow an old one."
      }
    ],
    "keywords": [
      "document control software",
      "HSE document control",
      "ISO document control software",
      "document control system",
      "controlled document software",
      "document approval workflow software",
      "read and acknowledge software",
      "safety document management",
      "electronic signature for safety documents"
    ]
  },
  {
    "slug": "environmental-monitoring-software",
    "name": "Environmental Monitoring",
    "summary": "Track air, water, emissions, biodiversity, and carbon with AI predictions and ESG reporting.",
    "title": "Environmental Monitoring & ESG Software | SafeTrack Pro",
    "description": "Track air quality, water quality, emissions, biodiversity and carbon with monitoring plans, dust and noise limits, complaints, AI analysis and ESG reporting.",
    "h1": "Environmental Monitoring Software with ESG Reporting",
    "lead": "Track air quality, water quality, emissions, biodiversity and carbon footprint in real time. Connected sensors push readings every few seconds. Each reading is checked against your permit limits, and supervisors are alerted at once when one is over.",
    "benefits": [
      {
        "title": "Live environmental data",
        "text": "Follow air, water, emissions and carbon records as your team enters or connects them, with area weather and air quality."
      },
      {
        "title": "Predictions, not just readings",
        "text": "AI predictions help you spot environmental issues early."
      },
      {
        "title": "ESG reporting",
        "text": "Automated ESG reporting turns environmental data into reports for stakeholders and regulators."
      }
    ],
    "capabilities": [
      "Air quality and water quality monitoring",
      "Emissions tracking",
      "Biodiversity and carbon footprint tracking",
      "Environmental health and sustainability index",
      "Readings you enter, import or connect",
      "AI predictions",
      "Automated ESG reporting",
      "Instant regulatory alerts",
      "Monitoring plan: sampling points with frequency and permit limits, reminders, overdue alerts, missed samples and 12-month baselines",
      "Dust fallout and noise monitoring against published guideline values you can replace with your permit limits",
      "Community complaints register with wind at the time, response deadlines, outcome and CAPA"
    ],
    "industries": [
      "oil-and-gas",
      "mining",
      "chemical",
      "manufacturing"
    ],
    "related": [
      "compliance-management-software",
      "hse-analytics-software",
      "hse-dashboard-software"
    ],
    "faqs": [
      {
        "q": "What does environmental monitoring track?",
        "a": "SafeTrack Pro tracks air quality, water quality, emissions, dust, noise, biodiversity and carbon footprint, from readings you enter, import or connect."
      },
      {
        "q": "Is it real-time?",
        "a": "Yes for connected sensors. Each sensor has its own device key and pushes readings directly, and the live view refreshes every 15 seconds. A reading over your permit limit alerts supervisors at once. Until you set a limit, the WHO guideline value is used."
      },
      {
        "q": "Does it support ESG reporting?",
        "a": "Yes. It includes automated ESG reporting based on your environmental data."
      }
    ],
    "keywords": [
      "environmental monitoring software",
      "environmental monitoring tools",
      "air quality monitoring software",
      "water quality monitoring software",
      "emissions tracking software",
      "carbon tracking software",
      "dust and noise monitoring",
      "environmental data management software"
    ]
  },
  {
    slug: 'compliance-management-software',
    name: 'Compliance Management',
    summary: 'Track regulatory requirements, deadlines, and expiries with real-time alerts.',
    title: 'HSE Compliance Management Software | SafeTrack Pro Global',
    description:
      'HSE compliance management software with automated regulatory tracking, real-time alerts, and one-click reporting aligned with OSHA, ISO 45001, and more.',
    h1: 'Compliance Management Software for Every Framework',
    lead:
      'Automated regulatory tracking, real-time alerts, and one-click reporting, with pre-built modules aligned with the standards your industry demands.',
    benefits: [
      {
        title: 'Never miss a deadline',
        text: 'Track every expiring permit, license, inspection, and corrective action, with alerts days or weeks in advance.'
      },
      {
        title: 'Aligned with your standards',
        text: 'Modules are aligned with OSHA, ISO 45001, ISO 14001, HIPAA, MLC 2006, ICAO SMS, MSHA, REACH, TSCA, and GDPR.'
      },
      {
        title: 'Reports on demand',
        text: 'One-click reporting helps you pull records quickly when auditors ask.'
      }
    ],
    capabilities: [
      'Automated regulatory tracking',
      'Real-time compliance alerts',
      'One-click reporting',
      'Overdue and expiry tracking for permits, licenses, inspections, and corrective actions',
      'Certification and training expiry alerts',
      'Audit trails across every module'
    ],
    showFrameworks: true,
    industries: ['healthcare', 'maritime', 'aviation', 'chemical'],
    related: ['document-control-software', 'workforce-management-software', 'hse-project-management-software'],
    faqs: [
      {
        q: 'Which standards and frameworks does SafeTrack Pro align with?',
        a: 'Workflows are aligned with OSHA, ISO 45001, ISO 14001, HIPAA, MLC 2006, ICAO SMS, MSHA, REACH, TSCA, and GDPR. Alignment does not imply certification or attestation unless stated on our Trust page.'
      },
      {
        q: 'Does the software make us compliant?',
        a: 'Software supports compliance but does not replace your own processes and professional judgment. SafeTrack Pro helps you track requirements, deadlines, and records so you can demonstrate compliance.'
      }
    ]
  },
  {
    "slug": "ai-risk-assessment-software",
    "name": "AI Risk Assessment",
    "summary": "Risk assessments on a 5 x 5 matrix with templates, actions and exports, plus an AI review that lists hazards and controls you may have missed.",
    "title": "Risk Assessment Software with AI Review | SafeTrack Pro",
    "description": "Risk assessment software with templates, a 5 x 5 risk matrix, actions with owners and due dates, PDF and Excel export, and an AI review of hazards and controls.",
    "h1": "Risk assessment software with an AI second opinion",
    "lead": "Write risk assessments from templates, score each hazard on a likelihood and severity matrix, record existing controls and the actions still needed, and export to PDF or Excel. The AI reviews a task or site you describe and lists hazards and controls you may have missed, with a confidence that drops when detail is missing.",
    "benefits": [
      {
        "title": "A matrix everyone reads the same way",
        "text": "Likelihood from rare to almost certain and severity from insignificant to catastrophic give a low, medium, high or extreme rating for each hazard."
      },
      {
        "title": "AI that shows its working",
        "text": "The AI returns a risk level, the specific hazards it found in your description, recommended controls and how sure it is. A competent person decides."
      },
      {
        "title": "Connected to the work and the future",
        "text": "Risk is assessed inside every permit to work, JHAs and JSAs come from the AI document generator, and a per-site forecast shows where risk is rising before incidents happen."
      }
    ],
    "capabilities": [
      "Point-of-work checks on a phone before each task, also without signal (Ready Check)", "Risk assessment register with templates",
      "5 x 5 likelihood and severity matrix with low, medium, high and extreme ratings",
      "Existing controls and recommended actions with a responsible person and due date",
      "Status workflow, comments, history and attachments",
      "PDF and Excel export, one assessment or all of them",
      "Next review date for every assessment",
      "AI risk review of a described task or site: risk level, hazards, controls and confidence",
      "JHAs, JSAs and method statements from the AI document generator",
      "Risk assessed inside every permit to work",
      "Risk forecast per site for the next 2 weeks, learned from your own records and checked against a simple average",
      "Free online risk matrix calculator"
    ],
    "industries": [
      "oil-and-gas",
      "manufacturing",
      "chemical",
      "construction"
    ],
    "related": [
      "permit-to-work-software",
      "ai-hse-document-generator",
      "hse-analytics-software"
    ],
    "faqs": [
      {
        "q": "What is risk assessment software?",
        "a": "Software for recording hazards, rating their risk, agreeing controls and tracking the actions, so assessments are consistent, reviewed on time and ready for audits."
      },
      {
        "q": "Does the AI replace a competent assessor?",
        "a": "No. It is a second opinion: it lists hazards and controls from what you describe and says how confident it is. A competent person makes and signs the assessment."
      },
      {
        "q": "Can I export risk assessments?",
        "a": "Yes, to PDF or Excel, one assessment at a time or all of them together."
      },
      {
        "q": "How does it connect to permit to work?",
        "a": "Risk assessments are integrated into the permit to work process, so hazards are reviewed as part of each permit request."
      }
    ],
    "keywords": [
      "risk assessment software",
      "AI risk assessment",
      "risk assessment tool",
      "JSA software",
      "job safety analysis software",
      "JHA software",
      "hazard identification software",
      "risk matrix software",
      "safety risk assessment software", "risk assessment tools", "risk assessment app", "safety risk assessment app"
    ]
  },
  {
    slug: 'hse-dashboard-software',
    name: 'Safety Dashboard',
    summary: 'Live KPIs, incident heatmaps, and compliance status, configurable for any role.',
    title: 'Real-Time HSE Dashboard Software | SafeTrack Pro Global',
    description:
      'Real-time HSE dashboards with live KPIs, incident heatmaps and compliance status, plus a Today on site board for supervisors, configurable for any industry and role.',
    h1: 'Real-Time HSE Dashboard Software',
    lead:
      'Live KPIs, incident heatmaps, and compliance status, configurable for any industry and any role.',
    benefits: [
      {
        title: 'Live KPIs',
        text: 'Configurable KPI cards for TRIR, LTIFR, compliance rate, training coverage, and incident frequency.'
      },
      {
        title: 'See where incidents cluster',
        text: 'Incident heatmaps show where problems concentrate across your sites.'
      },
      {
        title: 'Right view for each role',
        text: 'Configure dashboards for executives, site managers, and safety officers.'
      }
    ],
    capabilities: [
      'Live KPIs and KPI cards',
      'Incident heatmaps',
      'Compliance status at a glance',
      'Configurable for any industry and any role',
      'Single overview across sites, departments, and projects'
    ],
    industries: ['construction', 'manufacturing', 'oil-and-gas', 'education'],
    related: ['hse-analytics-software', 'hse-project-management-software', 'compliance-management-software'],
    faqs: [
      {
        q: 'Which KPIs can the dashboard show?',
        a: 'KPI cards cover TRIR, LTIFR, compliance rate, training coverage, and incident frequency, and are configurable.'
      },
      {
        q: 'Can different roles see different dashboards?',
        a: 'Yes. Dashboards are configurable for any industry and any role.'
      }
    ]
  },
  {
    slug: 'hse-analytics-software',
    name: 'Advanced Analytics',
    summary: 'Trend analysis, predictive modeling, and custom reporting for safety data.',
    title: 'HSE Analytics & Reporting Software | SafeTrack Pro Global',
    description:
      'HSE analytics software with trend analysis, predictive modeling, LTI trends, TRIR and LTIFR calculation, and custom reporting for your safety data.',
    h1: 'HSE Analytics Software That Turns Safety Data into Decisions',
    lead:
      'Trend analysis, predictive modeling, and custom reporting that turn safety data into decisions.',
    benefits: [
      {
        title: 'Spot patterns',
        text: 'View Lost Time Injury trends over weeks, months, and quarters to find patterns and forecast risk.'
      },
      {
        title: 'Rates without spreadsheets',
        text: 'Track exposure hours and compute TRIR, LTIFR, and DART rates without manual calculation.'
      },
      {
        title: 'Reports your way',
        text: 'Build custom reports for monthly and annual HSE reporting and for regulators.'
      }
    ],
    capabilities: [
      'Trend analysis',
      'Predictive modeling',
      'Custom reporting',
      'LTI Trend over weeks, months, and quarters',
      'Man-Hours Analysis with TRIR, LTIFR, and DART rates'
    ],
    industries: ['manufacturing', 'aviation', 'oil-and-gas', 'construction'],
    related: ['hse-dashboard-software', 'incident-reporting-software', 'ai-risk-assessment-software'],
    faqs: [
      {
        q: 'Can I calculate TRIR and LTIFR automatically?',
        a: 'Yes. Man-Hours Analysis tracks exposure hours and computes TRIR, LTIFR, and DART rates without manual spreadsheets.'
      },
      {
        q: 'Does it support custom reports?',
        a: 'Yes. Custom reporting lets you build the views you need for internal reviews and regulators.'
      }
    ]
  },
  {
    slug: 'workforce-management-software',
    name: 'Workforce & Training',
    summary: 'Personnel records, certifications, training, and role-based collaboration across sites.',
    title: 'HSE Workforce & Training Management | SafeTrack Pro Global',
    description:
      'Manage manpower, personnel records, certifications, inductions, and training compliance with expiry alerts and role-based access across sites.',
    h1: 'Workforce and Training Management Software for HSE Teams',
    lead:
      'Know exactly who is on site, where they are deployed, and whether they are trained, certified, and compliant before they start work.',
    benefits: [
      {
        title: 'Know your headcount',
        text: 'See how your workforce is allocated across sections, shifts, and disciplines, including contractor vs. staff ratios.'
      },
      {
        title: 'Expiry dates in view',
        text: 'Automatic expiry alerts for certifications, medicals, and training keep records current.'
      },
      {
        title: 'Collaboration by role',
        text: 'Role-based access across departments, shifts, and sites, with real-time task assignment and tracking.'
      }
    ],
    capabilities: [
      'Manpower Distribution with real-time headcount',
      'Full personnel records: certifications, medicals, inductions, and site access',
      'Contractor onboarding workflows',
      'Training & Competency: mandatory training, assessments, toolbox talks, refresher cycles',
      'Automatic expiry alerts',
      'Role-based access and real-time task assignment'
    ],
    industries: ['construction', 'maritime', 'healthcare', 'mining'],
    related: ['hse-project-management-software', 'compliance-management-software', 'incident-reporting-software'],
    faqs: [
      {
        q: 'Can I track training and certification expiry?',
        a: 'Yes. Training & Competency tracks mandatory training, competency assessments, toolbox talks, and refresher cycles, with automatic alerts before certifications expire.'
      },
      {
        q: 'Does it support contractors?',
        a: 'Yes. Workforce Management includes contractor onboarding workflows and contractor vs. staff ratios in manpower views.'
      }
    ]
  },
  {
    slug: 'toolbox-talk-generator',
    name: 'AI Toolbox Talk Generator',
    summary: 'A new toolbox talk every day, written from your own incidents, near misses, permits and weather.',
    title: 'AI Toolbox Talk Generator - Daily Safety Talks | SafeTrack Pro',
    description:
      'Generate a daily toolbox talk in seconds from your incidents, near misses, open actions, permits and local weather, or type any topic. Deliver, sign off and track every talk.',
    h1: 'AI Toolbox Talk Generator for Daily Safety Talks',
    lead:
      'Stop reading the same generic talk. Every morning SafeTrack writes a toolbox talk about what is actually happening on your site: last week’s near misses, open corrective actions, today’s permits and the weather forecast.',
    benefits: [
      { title: 'Relevant every day', text: 'Talks are built from your own records and today’s weather, so crews hear about real risks on their site.' },
      { title: 'Any topic in seconds', text: 'Type a topic such as working at height or heat stress and get a ready-to-deliver talk with key points and questions.' },
      { title: 'Proof of delivery', text: 'Record who attended and when, and keep a history of every talk for audits.' }
    ],
    capabilities: [
      'Automatic daily talk from incidents, near misses, observations, CAPA and permits',
      'Weather-aware topics (heat, rain, wind, lightning)',
      'Custom topic box for any subject',
      'Key points, discussion questions and a short quiz',
      'Delivery sign-off and talk history',
      'Personal details removed from incident text before it is used'
    ],
    industries: ['construction', 'oil-and-gas', 'mining', 'manufacturing'],
    related: ['incident-reporting-software', 'anonymous-safety-reporting', 'permit-to-work-software'],
    cta: { label: 'Generate today’s toolbox talk', to: '/toolbox-talks' },
    faqs: [
      { q: 'Where does the talk content come from?', a: 'From your company’s recent incidents, near misses, observations, open corrective actions, active permits and the local weather, or from the topic you type.' },
      { q: 'Should a supervisor review the talk?', a: 'Yes. Treat the talk as a strong draft and adapt it to your site before delivering it.' }
    ]
  },
  {
    slug: 'anonymous-safety-reporting',
    name: "Workplace Voice™",
    summary: 'Workers report hazards by QR code or web, anonymously, by voice, photo or text, in their own language.',
    title: "Workplace Voice™ Anonymous Safety Reporting by QR Code and Voice | SafeTrack Pro",
    description:
      'Let every worker report hazards, near misses and concerns anonymously by QR code or website, with voice, photo or video in 11 languages. Smart routing, tracking codes and Safety Impact rewards.',
    h1: 'Anonymous Safety Reporting for Every Worker',
    lead:
      'Workplace Voice gives every worker a safe way to speak up. They scan a QR code or open your company page, choose how much to share about themselves, and report in their own language - no login, no app to install.',
    benefits: [
      { title: 'People actually report', text: 'Anonymous, protected or named reporting, voice notes for workers who prefer not to type, and 11 languages.' },
      { title: 'The right person sees it', text: 'Admins route reports by type and project to the responsible supervisor or HSE lead.' },
      { title: 'Workers see action', text: 'Every report gets a tracking code. Workers can follow "You spoke, we acted" updates and earn Safety Impact points.' }
    ],
    capabilities: [
      'QR code posters, a public company page, and a report form you can put on your own website or intranet',
      'Voice, photo, video and text reports without login',
      'Anonymous, protected-identity or named reporting',
      'AI translation, summary and risk rating',
      'Routing per project and report type',
      'Tracking codes, two-way replies and Safety Impact rewards',
      'Repeat-report detection and abuse protection'
    ],
    industries: ['construction', 'mining', 'oil-and-gas', 'manufacturing'],
    related: ['incident-reporting-software', 'toolbox-talk-generator', 'compliance-management-software'],
    cta: { label: 'Find your company', to: '/voice' },
    faqs: [
      { q: 'Can the company see who reported?', a: 'Not for anonymous reports - no identity is collected. With protected identity, only SafeTrack holds the name and the company sees the report without it.' },
      { q: 'Do workers need an account?', a: 'No. Workers scan the QR code or open the company page and report straight away.' }
    ],
    keywords: ["Workplace Voice", "anonymous safety reporting", "anonymous hazard reporting app", "QR code hazard reporting", "speak up app", "whistleblowing safety", "near miss reporting app", "worker voice", "report in your language", "anonymous incident reporting", "environmental monitoring app", "noise monitoring", "emissions monitoring", "environmental data management", "incident report form", "accident reporting app", "safety observation app", "permit to work app", "electronic permit to work", "confined space permit", "work at height permit", "toolbox talk topics", "daily toolbox talk", "toolbox meeting", "safety talk ideas", "risk assessment template", "risk assessment app", "hazard identification", "JSA template", "PPE detection camera", "CCTV safety monitoring", "hard hat detection", "AI safety camera"]
  },
  {
    slug: 'csp-practice-exam',
    name: 'CSP Practice Exam',
    summary: 'A full-length CSP-style practice exam: 100 scenario questions, 4 hours, instant explanations.',
    title: 'CSP Practice Exam (100 Questions, 4 Hours) | SafeTrack Pro',
    description:
      'Prepare for the Certified Safety Professional exam with a full-length CSP-style practice test: 100 scenario questions, a 4-hour timer, instant scoring and explanations. Practice only.',
    h1: 'CSP Practice Exam: Full-Length, Timed Practice',
    lead:
      'Check your readiness before exam day with a CSP-style practice test. Questions follow the publicly published CSP exam outline and every answer comes with an explanation. This is practice: it is not the official CSP exam.',
    benefits: [
      { title: 'Realistic pacing', text: '100 scenario questions with a 4-hour timer, so you can practise managing your time.' },
      { title: 'Know where to improve', text: 'Instant scoring by domain shows which topics need more study.' },
      { title: 'Certificate of completion', text: 'Create an account and pass the full practice exam. With a paid plan you get a certificate of completion anyone can verify online.' }
    ],
    capabilities: [
      '100 scenario-based practice questions',
      '4-hour timer',
      'Instant scoring with an explanation for every answer',
      'Practice result bands: Platinum (90%+), Gold (85%+), Silver (80%+), Bronze (75%+), Pass (70%+)',
      'Certificate of completion with online verification',
      'Transcript (PDF) with your score for every topic',
      'Not the official exam: no CSP credential and no CEUs'
    ],
    industries: [],
    related: ['hse-project-management-software', 'workforce-management-software'],
    note:
      'Independent practice tool. CSP® is a registered mark of the Board of Certified Safety Professionals (BCSP). SafeTrack Pro Global is not affiliated with or endorsed by BCSP. Passing this practice exam does not grant the CSP credential, a licence or continuing education units (CEUs).',
    cta: { label: 'Try 10 free questions', to: '/csp-practice-exam/free-test' },
    faqs: [
      { q: 'Is this the official CSP exam?', a: 'No. It is an independent practice exam. To earn the CSP credential you must meet BCSP’s requirements and pass the official exam through BCSP.' },
      { q: 'Does it award CEUs or a certification?', a: 'No. It gives a certificate of completion for the practice exam only. It does not award CEUs, recertification points or any professional credential.' },
      { q: 'How long is the practice exam?', a: '100 scenario-based questions with a 4-hour time limit.' },
      { q: 'How do I get the certificate?', a: 'Create an account, take the full 100-question practice exam and score 70% or more. The certificate and the transcript come with any paid plan. The 14-day free trial does not include them. The exam itself is free, one a day, and your result is saved for 180 days, so you can choose a plan after you pass.' }
    ],
    keywords: ["CSP practice exam", "CSP practice test", "Certified Safety Professional practice questions", "CSP exam questions", "safety professional exam prep", "free CSP questions", "CSP exam preparation"]
  },
  {
    "slug": "capa-software",
    "name": "CAPA & Audit Ready",
    "summary": "Every open action in one tracker, 5-whys root cause, effectiveness checks and a one-click audit pack.",
    "title": "CAPA Software with One-Click Audit Pack | SafeTrack Pro Global",
    "description": "Corrective and preventive action (CAPA) software: one tracker for every action, 5-whys root cause, effectiveness checks by a second person, repeat-problem alerts and a one-click audit pack (PDF or CSV).",
    "h1": "CAPA software that proves the fix worked",
    "lead": "See every open action from incidents, inspections, worker reports and site checks in one list. Find the root cause, fix it, then prove it worked before you close it. When the auditor comes, pick the modules and download the pack.",
    "benefits": [
      {
        "title": "One tracker for every action",
        "text": "CAPAs, inspection actions, dropped-object findings, spills, overdue bypasses, failed critical controls and racking damage in one list, with owner workload."
      },
      {
        "title": "Root cause before the fix",
        "text": "High and critical CAPAs need at least three \"why\" steps, a root cause and a preventive action before they can be marked done."
      },
      {
        "title": "Proof it worked",
        "text": "Someone other than the person who did the work checks effectiveness after the agreed time. If it did not work, the CAPA reopens as a new cycle."
      },
      {
        "title": "Audit ready in one click",
        "text": "Choose the modules and the period: get one PDF audit pack with a readiness list, or a ZIP of CSV files. Every figure comes from your own records."
      }
    ],
    "capabilities": [
      "Action tracker across 7 sources with overdue, due this week and no-owner counts",
      "CAPA cycle: problem, containment, 5 whys, root cause category, corrective and preventive action",
      "Effectiveness check by a different person, not before the check date unless a reason is given",
      "Repeat-problem finder: the same checklist item, incident type and place, spill area or failed control coming back",
      "Flags problems that came back after a CAPA was closed as effective",
      "Daily reminders for overdue CAPAs and due effectiveness checks",
      "Audit pack PDF or ZIP from 40+ modules, with personal-data modules marked"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "manufacturing",
      "mining",
      "chemical",
      "healthcare"
    ],
    "related": [
      "incident-reporting-software",
      "safety-inspection-software",
      "compliance-management-software"
    ],
    "keywords": ["CAPA software", "corrective and preventive action software", "corrective action tracking", "action tracker", "5 whys root cause analysis", "effectiveness check", "audit ready", "audit pack", "ISO 45001 corrective action", "safety audit software", "repeat incident analysis", "audit findings tracking", "corrective and preventive action"],
    "faqs": [
      {
        "q": "What does CAPA mean?",
        "a": "Corrective and preventive action: fixing the cause of a problem that happened (corrective) or could happen (preventive), and checking that the fix worked."
      },
      {
        "q": "How does the effectiveness check work?",
        "a": "When the work is done, a check date is set (30 days by default). A supervisor who did not do the work records whether it worked. If not, the CAPA reopens and the root cause is looked at again."
      },
      {
        "q": "What is in the audit pack?",
        "a": "A cover, a list of open points an auditor will ask about (overdue actions, expired certificates, chemicals without a safety data sheet and more), then each module you chose. All figures are counted from your records."
      }
    ]
  },
  {
    "slug": "safety-inspection-software",
    "name": "Inspections & Equipment Tags",
    "summary": "Phone checklists with photos, automatic actions for failed items, schedules and QR safety tags for equipment.",
    "title": "Safety Inspection Software & QR Equipment Tags | SafeTrack Pro Global",
    "description": "Safety inspection software: run checklists on a phone with photos and signature, and turn failed items into actions. Schedule inspections, and tag equipment with QR codes that show if it is safe to use.",
    "h1": "Inspections that turn findings into fixes",
    "lead": "Use a ready checklist or build your own, inspect on a phone, photograph what is wrong and sign. Failed items become actions with an owner and a due date. Every ladder, harness, extinguisher, scaffold or gas detector gets a QR tag that tells people whether it is safe to use.",
    "benefits": [
      {
        "title": "Checklists on a phone",
        "text": "Answers are saved as you go; add photos per question, sign at the end and download the PDF report."
      },
      {
        "title": "Failed items become actions",
        "text": "Each failed item asks for an owner and a due date, then shows in the action tracker until it is fixed and verified."
      },
      {
        "title": "QR tags that say \"do not use\"",
        "text": "Equipment status comes from its inspections and certificates: overdue or failed items show DO NOT USE when scanned."
      }
    ],
    "capabilities": [
      "Library checklists: site walk, scaffold, ladder, harness, extinguisher, lifting gear, forklift, lab safety, eyewash, autoclave and more",
      "Company checklists with critical items and number ranges",
      "Schedules with reminders and overdue lists",
      "Equipment register with certificates, inspection intervals and QR tags",
      "Public tag scan only if your company switches it on",
      "Insights: most failed items and sites"
    ],
    "industries": [
      "construction",
      "manufacturing",
      "oil-and-gas",
      "mining",
      "healthcare"
    ],
    "related": [
      "capa-software",
      "permit-to-work-software",
      "lockout-tagout-software"
    ],
    "keywords": ["safety inspection software", "inspection checklist app", "equipment inspection software", "QR code equipment tags", "scaffold inspection app", "harness inspection", "fire extinguisher inspection", "lifting equipment inspection", "safety audit checklist", "mobile inspection app", "safety inspection app", "site inspection checklist", "workplace inspection"],
    "faqs": [
      {
        "q": "Can workers inspect from a phone?",
        "a": "Yes. Checklists run on a phone with photos per question and a signature at the end. Answers are saved as you go."
      },
      {
        "q": "How does the QR tag know if equipment is safe?",
        "a": "From the register: a failed inspection, an overdue inspection or an expired certificate changes the tag to DO NOT USE or INSPECT BEFORE USE."
      }
    ]
  },
  {
    "slug": "chemical-safety-software",
    "name": "Chemical Safety",
    "summary": "Chemical register with SDS data, a store layout planner, container QR scanning, new-chemical approval, exposure monitoring and major-hazard thresholds.",
    "title": "Chemical Safety Management Software | SafeTrack Pro Global",
    "description": "Chemical safety software: register with SDS data, store layout planner, container QR scanning, exposure monitoring, Seveso and PSM thresholds, responder pack.",
    "h1": "Chemical safety that checks before it goes wrong",
    "lead": "Keep every chemical, where it is stored and its safety data in one register. Before a new chemical is bought, the system checks what it will be stored next to and whether a safer alternative is needed. It also checks whether the site moves closer to a legal threshold.",
    "benefits": [
      {
        "title": "Storage you can trust",
        "text": "Compatibility checks between chemicals stored together, using the EPA chemical compatibility chart groups, and a planner that shows which chemicals can share a cabinet."
      },
      {
        "title": "Every container tracked from a phone",
        "text": "Print a QR label for each container. Scanning it records use, receipt, opening, stock counts and moves, and stops a move next to a chemical it can react with."
      },
      {
        "title": "Approval before purchase",
        "text": "Carcinogens, toxic substances, old safety data sheets and threshold quantities are flagged before a second person approves."
      },
      {
        "title": "Know your exposure and thresholds",
        "text": "Exposure results against your limits, a mixture index for several chemicals, and site totals against Seveso III and OSHA PSM thresholds."
      }
    ],
    "capabilities": [
      "Chemical register with PubChem lookup and SDS details",
      "Compatibility checks by reactive group",
      "New-chemical approval with automatic checks",
      "Exposure monitoring: 8-hour TWA, STEL, action level, mixture index",
      "Major-hazard screening against Seveso III Annex I and OSHA 1910.119 Appendix A",
      "Spill response guide from hazards and SDS text, spill reports and close-out",
      "Hazardous waste containers and collection records; lab calculators",
      "Chemical overview: what needs doing now, stores with their hazard mix, recent container activity",
      "Store layout planner: cabinet type for each chemical, cabinets split when chemicals react, cabinets not to place side by side",
      "Container QR labels with phone scanning: use, receipt, opening, stock count, move and disposal, with a usage log and days of stock left",
      "Emergency responder pack (PDF): chemicals by store with UN numbers, amounts, special dangers and spill kit and eyewash status",
      "CAPA from a spill or an exposure result over the limit; chemical items on the Today on site board",
      "Stocktake by scanning: every container in a store is scanned, containers not found are listed and amounts are updated when the count closes",
      "Store quantity limits you enter (licence, fire certificate, local rules), added up in litres or kilograms, checked on moves, deliveries and requests",
      "Low stock reorders sent through new-chemical approval with the same checks before purchase",
      "Air monitoring plan per exposure group, with the next sample moved on by each result and reminders before it is due",
      "Substitution reviews for carcinogens, mutagens, reproductive toxicants, sensitisers and fatal-toxicity chemicals, with alternatives, decision and review date",
      "SDS review requests e-mailed to suppliers in one step, or automatically before the review date (off by default)",
      "Suggested reactivity groups from the SDS hazard codes and PubChem, confirmed in one step"
    ],
    "industries": [
      "chemical",
      "oil-and-gas",
      "manufacturing",
      "healthcare",
      "mining"
    ],
    "related": [
      "laboratory-safety-software",
      "capa-software",
      "safety-inspection-software"
    ],
    "keywords": ["chemical safety software", "chemical inventory software", "chemical inventory management software", "chemical management software", "chemical management system", "chemical inventory tracking software", "COSHH software", "COSHH assessment software", "SDS management", "chemical compatibility chart", "chemical storage compatibility", "exposure monitoring software", "TWA calculator", "Seveso III threshold", "OSHA PSM threshold quantity", "chemical spill response", "hazardous waste tracking", "chemical register", "COSHH assessment", "chemical storage compatibility chart"],
    "faqs": [
      {
        "q": "Where do the threshold quantities come from?",
        "a": "From the official texts: Seveso III Directive Annex I and OSHA 29 CFR 1910.119 Appendix A. You classify each chemical; the system adds up the site totals."
      },
      {
        "q": "Does it set exposure limits for me?",
        "a": "No. You enter the limit from the safety data sheet or your national list; the system calculates the average, the percentage of the limit and mixtures."
      }
    ]
  },
  {
    "slug": "laboratory-safety-software",
    "name": "Laboratory Safety",
    "summary": "Sharps injury log with the post-exposure clock, biological agent register and lab equipment readiness.",
    "title": "Laboratory & Hospital Lab Safety Software | SafeTrack Pro Global",
    "description": "Lab safety software for hospitals and laboratories: sharps injury log with OSHA fields, a 72-hour PEP clock and follow-ups. Biological agents by risk group, and checks of cabinets, fume hoods, autoclaves and eyewash.",
    "h1": "Laboratory safety that never misses the PEP window",
    "lead": "Record needlesticks and splashes in minutes, alert occupational health at once and track the post-exposure decision against the 72-hour window. Check that every lab has in-date biosafety cabinets, working eyewash stations and the right containment for its agents.",
    "benefits": [
      {
        "title": "The exposure clock",
        "text": "Supervisors are alerted immediately; the hours left to decide on post-exposure treatment are shown, with a reminder if no decision is recorded."
      },
      {
        "title": "Sharps log done for you",
        "text": "Device type and brand, department and how it happened, as the OSHA sharps injury log asks, exported without names."
      },
      {
        "title": "Lab readiness at a glance",
        "text": "Each lab turns red or amber when a biosafety cabinet is out of date, an eyewash missed its weekly test or an agent needs more containment."
      }
    ],
    "capabilities": [
      "Sharps and blood or body fluid exposure reports from a phone",
      "PEP decision, source testing status, hepatitis B status and follow-up tests set by the clinician",
      "Device analysis: which devices injure, with or without a safety feature",
      "Biological agent register with WHO risk groups and lab biosafety level checks",
      "Biosafety cabinet, fume hood, autoclave and eyewash equipment with QR tags and checklists",
      "Biological spill guide; workers see only their own exposure records"
    ],
    "industries": [
      "healthcare",
      "chemical",
      "education"
    ],
    "related": [
      "chemical-safety-software",
      "safety-inspection-software",
      "capa-software"
    ],
    "keywords": [
      "laboratory safety software",
      "lab safety management",
      "hospital lab safety",
      "sharps injury log",
      "needlestick injury reporting",
      "post exposure prophylaxis tracking",
      "bloodborne pathogens compliance",
      "biosafety software",
      "biological safety cabinet certification",
      "eyewash station inspection",
      "autoclave biological indicator log"
    ],
    "faqs": [
      {
        "q": "Are test results stored?",
        "a": "No. Only the decision and the status of follow-up tests are recorded. Results stay in the medical record."
      },
      {
        "q": "Which follow-up tests are scheduled?",
        "a": "The clinician adds them with their dates from current guidance; the system reminds occupational health when one is overdue."
      }
    ]
  },
  {
    "slug": "lockout-tagout-software",
    "name": "Lockout / Tagout & Isolation",
    "summary": "Machine lockout procedures, process isolations verified by a second person and release rules that follow OSHA 1910.147.",
    "title": "Lockout Tagout (LOTO) & Isolation Software | SafeTrack Pro Global",
    "description": "Lockout tagout and isolation software with approved procedures for each machine. Every energy point is locked and a second person verifies zero energy. Only the person who applied the lock or a supervisor releases it. Isolations are linked to permits.",
    "h1": "Lockout and isolation with no shortcuts",
    "lead": "Write machine-specific lockout procedures, get them approved, then lock every energy point, prove zero energy and release safely. On process plants, isolations sit on the permit and must be verified by a different person.",
    "benefits": [
      {
        "title": "No procedure, no lockout",
        "text": "A machine without an approved procedure cannot be locked out in the system."
      },
      {
        "title": "Two people, every time",
        "text": "The person who isolates cannot verify their own isolation."
      },
      {
        "title": "Safe release",
        "text": "Only the person who applied the lock, or a supervisor, can release it (OSHA 1910.147(e)(3)), and only after people are clear."
      }
    ],
    "capabilities": [
      "Machine procedures with energy points, magnitudes and verification steps, printable placard",
      "Lockouts: lock each point, verify zero energy, release with a note",
      "Process isolations on permits: isolate, verify, remove or hand over",
      "Permit closure blocked while isolations are still in place",
      "Shift handover lists every open isolation"
    ],
    "industries": [
      "manufacturing",
      "oil-and-gas",
      "mining",
      "chemical"
    ],
    "related": [
      "permit-to-work-software",
      "safety-inspection-software",
      "capa-software"
    ],
    "keywords": ["lockout tagout software", "LOTO software", "energy isolation software", "isolation management", "OSHA 1910.147", "machine specific lockout procedure", "zero energy verification", "permit isolation register", "LOTO procedure software", "lockout tagout app", "energy control procedure"],
    "faqs": [
      {
        "q": "Does it replace physical locks?",
        "a": "No. It records and controls the steps around the physical locks and tags so nothing is skipped or forgotten."
      }
    ]
  },
  {
    "slug": "enclosed-space-entry-software",
    "name": "Enclosed & Confined Space Entry",
    "summary": "Entry refused unless the atmosphere, attendant, rescue gear and ventilation are right; rescue drills tracked.",
    "title": "Enclosed & Confined Space Entry Software | SafeTrack Pro Global",
    "description": "Enclosed and confined space entry software with a register of spaces. Entry is refused unless the gas test meets your limits and an attendant, rescue equipment and ventilation are in place. See people in and out, and track rescue drills.",
    "h1": "Enclosed space entry that stops unsafe entries",
    "lead": "Enclosed spaces kill rescuers as well as entrants. Log every entry against your own atmosphere limits, name the attendant, confirm rescue gear and ventilation, and see who is inside right now. Track entry and rescue drills for every vessel or site.",
    "benefits": [
      {
        "title": "No test, no entry",
        "text": "Every limit you set must be measured and met, or the entry is refused with the reasons."
      },
      {
        "title": "Someone stays outside",
        "text": "An attendant who is not one of the entrants must be named."
      },
      {
        "title": "Drills that do not slip",
        "text": "Each vessel shows its last drill and next due date; SOLAS III/19 asks for at least every two months."
      }
    ],
    "capabilities": [
      "Register of enclosed spaces per vessel or site with known hazards",
      "Atmosphere limits from your own safety management system",
      "Entry log: entrants, attendant, communications, readings, who authorised it",
      "Stop-entry button that alerts supervisors at once",
      "Entry and rescue drill log with overdue reminders",
      "Gas tests on permits for confined spaces on process plants"
    ],
    "industries": [
      "maritime",
      "oil-and-gas",
      "chemical",
      "mining"
    ],
    "related": [
      "permit-to-work-software",
      "lockout-tagout-software",
      "capa-software"
    ],
    "keywords": [
      "enclosed space entry software",
      "confined space entry software",
      "enclosed space entry permit",
      "confined space gas test",
      "SOLAS enclosed space drill",
      "ship safety software",
      "maritime safety management",
      "rescue drill tracking"
    ],
    "faqs": [
      {
        "q": "Which gas limits does it use?",
        "a": "The ones you set from your safety management system. The IMO recommendations for entering enclosed spaces were revised in 2025 (MSC.581(110)); use your company procedure."
      }
    ]
  },
  {
    "slug": "ready-check-software",
    "name": "Ready Check™",
    "summary": "A 60-second pre-task check of the life-saving controls, with a fixed GO / STOP rule, stop-work authority and a lone-worker timer.",
    "title": "Ready Check™ Pre-Task Safety Check & Stop Work App | SafeTrack Pro",
    "description": "Ready Check™: workers confirm the life-saving controls for their task on a phone before starting. Any missing control means STOP, by a fixed rule, not AI. Stop-work authority, lone-worker timer and lessons from past incidents.",
    "h1": "Ready Check™: are the controls in place before work starts?",
    "lead": "Most serious injuries happen when a known control was missing on the day. Ready Check asks the worker, in under a minute, whether each life-saving control for the task is really in place. One \"no\" means STOP until it is fixed, and the supervisor sees it straight away.",
    "benefits": [
      {
        "title": "A fixed GO / STOP rule",
        "text": "The decision is a rule, never AI: if a critical control is missing, the answer is STOP."
      },
      {
        "title": "Stop-work that sticks",
        "text": "A worker who stops a job is recorded and backed up; their own stop needs a different supervisor to release it."
      },
      {
        "title": "Nobody works alone unseen",
        "text": "Lone workers set a finish time; if they do not check in, supervisors are alerted in the app and by e-mail."
      },
      {
        "title": "Learn before you start",
        "text": "Lessons published from past incidents on the same task appear at the start of the check."
      }
    ],
    "capabilities": [
      "Task-based checks of life-saving controls (work at height, energy isolation, confined space, lifting and more)",
      "GO / STOP decided by a fixed rule; STOP alerts supervisors at once",
      "Stop-work records and release by a different supervisor",
      "Lone-worker timer with escalating alerts (not an emergency service)",
      "Board of today's checks, stops and controls-in-place score",
      "Ready Check questions available in English, French, Spanish, Portuguese and Swahili"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining",
      "manufacturing",
      "chemical"
    ],
    "related": [
      "capa-software",
      "permit-to-work-software",
      "mining-critical-controls"
    ],
    "keywords": [
      "Ready Check",
      "pre-task safety check app",
      "take 5 app",
      "last minute risk assessment app",
      "stop work authority app",
      "life saving rules check",
      "pre start safety check",
      "lone worker app",
      "lone worker check in",
      "critical control check",
      "safety check before work"
    ],
    "faqs": [
      {
        "q": "How is Ready Check different from a JSA?",
        "a": "A JSA plans the work. Ready Check confirms, on the day and at the work front, that the controls the plan relies on are actually in place."
      },
      {
        "q": "Does it decide with AI?",
        "a": "No. GO or STOP is a fixed rule: any critical control answered \"no\" means STOP."
      },
      {
        "q": "Is the lone-worker timer an emergency service?",
        "a": "No. It alerts your own supervisors when a check-in is missed. Keep your emergency arrangements in place."
      }
    ]
  },
  {
    "slug": "scan-before-use-equipment-verification",
    "name": "Scan Before Use™",
    "summary": "Scan the QR tag on a ladder, harness, extinguisher or lifting gear and see at once whether it is safe to use.",
    "title": "Scan Before Use™ QR Equipment Verification | SafeTrack Pro",
    "description": "Scan Before Use™: every item of equipment gets a QR tag. Scanning it shows SAFE TO USE, INSPECT BEFORE USE or DO NOT USE, worked out from its inspections and certificates. Failed critical items are taken out of service automatically.",
    "h1": "Scan Before Use™: know if equipment is safe before you touch it",
    "lead": "A paper tag cannot tell you that a harness failed yesterday or that a crane certificate expired last week. Scan Before Use can: the tag on each item reads its live status from the register.",
    "benefits": [
      {
        "title": "The status is always current",
        "text": "Worked out from the last inspection, the inspection interval and the certificate date, every time someone scans."
      },
      {
        "title": "Failures take it out of service",
        "text": "A critical failure in an inspection marks the item DO NOT USE and alerts supervisors at once."
      },
      {
        "title": "Your choice who can scan",
        "text": "By default only signed-in staff see the status; switch on a public view (status only, no names or location) if you want."
      }
    ],
    "capabilities": [
      "QR tags for ladders, harnesses, scaffolds, extinguishers, lifting gear, forklifts, gas detectors, lab equipment and more",
      "Status order: retired, do not use, certificate expired, inspection overdue, not inspected, safe to use",
      "Inspect straight from the scan with the right checklist",
      "Certificates and inspection intervals per equipment type",
      "Printable tag labels and a full history per item"
    ],
    "industries": [
      "construction",
      "manufacturing",
      "oil-and-gas",
      "mining",
      "healthcare"
    ],
    "related": [
      "safety-inspection-software",
      "capa-software",
      "lockout-tagout-software",
      "equipment-maintenance-tracking-software"
    ],
    "keywords": [
      "Scan Before Use",
      "QR code equipment inspection",
      "equipment safety tag",
      "QR safety tag",
      "pre use equipment check",
      "scaffold tag QR",
      "harness inspection QR",
      "lifting equipment register",
      "equipment register software",
      "do not use tag"
    ],
    "faqs": [
      {
        "q": "What happens when an inspection fails?",
        "a": "If a critical item fails, the equipment is marked DO NOT USE automatically and supervisors are alerted. Only a passing inspection by a supervisor brings it back."
      },
      {
        "q": "Can anyone scan the tag?",
        "a": "Only if your company switches on the public view, which shows the status alone. Otherwise people must sign in."
      }
    ]
  },
  {
    "slug": "simops-management-software",
    "name": "SIMOPS Management",
    "summary": "See which permits overlap in time and place, and which combinations must not run together.",
    "title": "SIMOPS Management Software (Simultaneous Operations) | SafeTrack Pro",
    "description": "SIMOPS software: finds permits that overlap in time at the same location and checks each pair against simultaneous-operations rules (for example hot work with line breaking, or radiography). A STOP combination blocks the permit from starting.",
    "h1": "SIMOPS management that stops clashing work",
    "lead": "Hot work next to line breaking, radiography beside other crews, lifts over live plant: the danger is often the combination, not the single job. SIMOPS checks every live or approved permit against the others at the same place and time.",
    "benefits": [
      {
        "title": "Clashes found automatically",
        "text": "Permits overlapping in time at the same location are listed with the rule for their two work types."
      },
      {
        "title": "STOP means it cannot start",
        "text": "A permit cannot be activated while a STOP combination is live at the same location."
      },
      {
        "title": "Review where it is a judgement",
        "text": "REVIEW combinations explain what to agree: controls, gas monitoring or exclusion zones."
      }
    ],
    "capabilities": [
      "Overlap search across live, approved and suspended permits for the next hours or days",
      "Rules by work type pair (STOP or REVIEW) with the reason shown",
      "Permit start gate: blocked by a STOP clash, unverified isolations or an out-of-date gas test",
      "Overrides only by supervisors, with a reason, logged and e-mailed",
      "Zones and bypassed devices shown with the permits in the area"
    ],
    "industries": [
      "oil-and-gas",
      "chemical",
      "construction",
      "mining"
    ],
    "related": [
      "permit-to-work-software",
      "management-of-change-software",
      "lockout-tagout-software"
    ],
    "keywords": [
      "SIMOPS",
      "simultaneous operations management",
      "SIMOPS matrix",
      "permit clash detection",
      "permit to work conflict",
      "hot work and line breaking",
      "radiography exclusion zone",
      "oil and gas permit software",
      "SIMOPS software"
    ],
    "faqs": [
      {
        "q": "Where do the SIMOPS rules come from?",
        "a": "A built-in set of common combinations (for example hot work with line breaking is STOP). Your own site rules and permit coordinator still decide."
      },
      {
        "q": "Can a STOP be overridden?",
        "a": "Only by a supervisor with a written reason, which is logged on the permit and e-mailed to other supervisors."
      }
    ]
  },
  {
    "slug": "management-of-change-software",
    "name": "Management of Change (MOC)",
    "summary": "Changes reviewed, approved and closed with a pre-start safety review, and temporary changes that cannot be forgotten.",
    "title": "Management of Change (MOC) Software with PSSR | SafeTrack Pro",
    "description": "Management of change software: describe the change and its technical basis, assess the safety impact, approve it, update procedures and training, run the pre-start safety review (PSSR) and close it. Temporary changes carry an end date and reminders. Built around OSHA 1910.119(l).",
    "h1": "Management of change that closes properly",
    "lead": "Many process incidents start with a change nobody fully reviewed, or a \"temporary\" change still in place years later. MOC keeps every change on a path: review, approval, updated procedures and training, pre-start safety review, then close.",
    "benefits": [
      {
        "title": "Nothing starts half-reviewed",
        "text": "A change needing a pre-start safety review cannot be closed until the PSSR inspection is done."
      },
      {
        "title": "Temporary means temporary",
        "text": "Temporary changes have an end date, and owners and supervisors are reminded before and after it."
      },
      {
        "title": "Everything the standard asks",
        "text": "Technical basis, safety impact, procedures, training and process safety information updated: recorded on the change."
      }
    ],
    "capabilities": [
      "Change types, risk level, owner and approval",
      "Checklist of procedures, training and process safety information updates",
      "Pre-start safety review (OSHA 1910.119(i)) started from the change",
      "Temporary change expiry with reminders",
      "Open temporary changes shown in shift handover",
      "Included in the audit pack"
    ],
    "industries": [
      "oil-and-gas",
      "chemical",
      "manufacturing",
      "mining"
    ],
    "related": [
      "simops-management-software",
      "permit-to-work-software",
      "capa-software"
    ],
    "keywords": [
      "management of change software",
      "MOC software",
      "MOC process",
      "OSHA 1910.119 management of change",
      "PSSR",
      "pre-start safety review",
      "temporary change management",
      "process safety management software",
      "change control safety"
    ],
    "faqs": [
      {
        "q": "Does it cover OSHA PSM?",
        "a": "It follows the elements of OSHA 1910.119(l) and the pre-start safety review in 1910.119(i). Your own PSM programme decides which changes need it."
      },
      {
        "q": "What about temporary changes?",
        "a": "They have an end date. The system reminds the owner and supervisors, and shows them in every shift handover until removed."
      }
    ]
  },
  {
    "slug": "mining-critical-controls",
    "name": "Mining Critical Controls",
    "summary": "Field verification of the controls that prevent fatalities, with immediate action when one fails.",
    "title": "Mining Critical Control Management Software | SafeTrack Pro",
    "description": "Critical control management for mines: the fatal risks and their critical controls, verified in the field by supervisors. A failed control needs an immediate action and stays open until closed. Repeat failures and blind spots are flagged.",
    "h1": "Critical controls verified where the work happens",
    "lead": "Most mines know their fatal risks and the controls that prevent them. The gap is checking, in the field, that each control is actually working today. Critical control verification makes that check quick and makes every failure visible.",
    "benefits": [
      {
        "title": "Fatal risks set up for you",
        "text": "A starting library of fatal risks and critical controls is loaded; adapt it to your mine."
      },
      {
        "title": "A failure is acted on now",
        "text": "Any failed control needs the immediate action recorded (for example work stopped, area barricaded) before the check is saved."
      },
      {
        "title": "See what is not being checked",
        "text": "Areas and risks without recent verifications, and controls that keep failing, are flagged."
      }
    ],
    "capabilities": [
      "Fatal risk and critical control library, editable per company",
      "Field verification on a phone, area by area",
      "Failed checks become open actions; repeat failures flagged in CAPA",
      "Links to fit for shift, ground TARP, blasting and the underground tag board",
      "Included in the audit pack"
    ],
    "industries": [
      "mining"
    ],
    "related": [
      "fit-for-shift-assessment",
      "ground-tarp-software",
      "capa-software"
    ],
    "keywords": [
      "critical control management",
      "critical control verification",
      "mining critical controls",
      "ICMM critical control management",
      "fatal risk management mining",
      "CCM software",
      "mining safety software",
      "field control verification"
    ],
    "faqs": [
      {
        "q": "What is critical control management?",
        "a": "Identifying the controls that prevent a fatal event and regularly checking, in the field, that each one is in place and working."
      },
      {
        "q": "What happens when a control fails?",
        "a": "The supervisor records the immediate action, the check stays open until it is closed, and repeat failures are flagged for root-cause analysis."
      }
    ]
  },
  {
    "slug": "ground-tarp-software",
    "name": "Ground TARP",
    "summary": "Trigger action response plans for ground and slope hazards: readings move the level to amber or red and tell people what to do.",
    "title": "Ground TARP Software (Trigger Action Response Plans) | SafeTrack Pro",
    "description": "Ground TARP software for mines: set green, amber and red triggers and the actions for each level. Every reading updates the level. A move to amber or red alerts the right people with the actions to take. Slope and tailings monitoring with failure-time estimates.",
    "h1": "Ground TARP: from a reading to the right action",
    "lead": "A TARP only works if people know, the moment a reading changes, which level they are in and what to do. Ground TARP turns each reading into a level and puts the actions in front of the people who must act.",
    "benefits": [
      {
        "title": "Your triggers, your actions",
        "text": "Set the amber and red trigger values and the actions for each level for every monitored point."
      },
      {
        "title": "Instant escalation",
        "text": "A move to amber or red alerts supervisors at once; red also sends e-mail."
      },
      {
        "title": "See it coming",
        "text": "Slope and tailings readings show the trend and an inverse-velocity estimate of failure time."
      }
    ],
    "capabilities": [
      "TARPs per location and parameter (movement, water, crack width, pressure)",
      "Green, amber and red actions shown with each reading",
      "Readings history with who recorded them",
      "Slope and tailings monitoring points with your own trigger rates",
      "Inverse-velocity (Fukuzono) trend estimate"
    ],
    "industries": [
      "mining",
      "construction"
    ],
    "related": [
      "mining-critical-controls",
      "fit-for-shift-assessment",
      "capa-software"
    ],
    "keywords": [
      "TARP",
      "trigger action response plan",
      "ground control TARP",
      "mining TARP software",
      "slope monitoring software",
      "tailings dam monitoring",
      "inverse velocity method",
      "geotechnical monitoring",
      "ground control management plan"
    ],
    "faqs": [
      {
        "q": "Who sets the trigger values?",
        "a": "Your geotechnical engineer. The system applies them; it does not invent thresholds."
      },
      {
        "q": "Is the failure-time estimate a prediction?",
        "a": "It is the standard inverse-velocity trend method, a guide for your engineer, not a guarantee."
      }
    ]
  },
  {
    "slug": "fit-for-shift-assessment",
    "name": "Fit for Shift Assessment",
    "summary": "A quick fatigue check before safety-critical work, based on recent sleep and hours awake, with the controls to apply.",
    "title": "Fit for Shift Fatigue Assessment App | SafeTrack Pro",
    "description": "Fit for shift assessment: before a shift, workers enter sleep in the last 24 and 48 hours and the shift times. The fatigue rule shows fit, at risk or not fit for safety-critical work, with the controls to apply. Roster checks for long shifts and short rest.",
    "h1": "Fit for shift: fatigue checked before it causes an incident",
    "lead": "Fatigue from long rosters and short sleep is a common cause of incidents with mobile plant and isolation work. Fit for Shift is a one-minute check with a clear rule and clear controls, not a judgement call made at 5 a.m.",
    "benefits": [
      {
        "title": "A clear sleep rule",
        "text": "At least 5 hours of sleep in the last 24 hours and 12 in the last 48. By the end of the shift, you must not have been awake longer than that sleep allows."
      },
      {
        "title": "Safety-critical work protected",
        "text": "Someone who fails the rule is \"not fit\" for safety-critical work such as driving, operating plant or isolation, and \"at risk\" otherwise."
      },
      {
        "title": "Controls, not blame",
        "text": "Each result lists what to do: reassign the task, extra breaks, a buddy, no driving home."
      }
    ],
    "capabilities": [
      "Sleep in the last 24 and 48 hours, wake time and shift times",
      "Fit / at risk / not fit with the reasons",
      "Roster checks: shifts over 12 hours, rest under 10 hours, night work",
      "Supervisors see results; personal data kept out of shared reports",
      "Part of the mining workspace, usable on any site"
    ],
    "industries": [
      "mining",
      "oil-and-gas",
      "construction",
      "manufacturing"
    ],
    "related": [
      "mining-critical-controls",
      "ready-check-software",
      "ground-tarp-software"
    ],
    "keywords": [
      "fit for shift",
      "fitness for duty app",
      "fatigue risk management",
      "fatigue assessment tool",
      "prior sleep wake model",
      "shift worker fatigue",
      "fatigue management mining",
      "fit for work check"
    ],
    "faqs": [
      {
        "q": "Where does the sleep rule come from?",
        "a": "It follows the widely used prior sleep and wake model (5 hours in 24, 12 in 48, wake time not longer than sleep in 48 hours). Your fatigue management plan can be stricter."
      },
      {
        "q": "Who sees a worker's result?",
        "a": "The worker and supervisors. Fit for shift records are personal data and cannot be included in records shared with clients."
      }
    ]
  }
,
  {
    video: { id: 'Os6AXVK-ll0', title: 'SafeTrack AI live check: safety problems found on real site video', note: 'SafeTrack AI on open-licence footage from Wikimedia Commons (Subhashish Panigrahi, CC BY-SA 4.0; Acabashi, CC BY-SA 4.0; Roman Ryabenko, CC0). Boxes added by SafeTrack; the clip is shared under CC BY-SA 4.0.' },
    slug: 'site-check-software',
    name: 'AI Site Check & Inspection Readiness',
    summary: 'Photo, video and camera checks that mark only problems, a fix list with after-photo proof and a pre-inspection report.',
    title: 'AI Site Safety Check & Inspection Readiness | SafeTrack',
    description:
      'Find safety problems from site photos, video and cameras before an inspector does: missing PPE, uncontrolled hazards, fire risks, then fix and prove it.',
    h1: 'Find and fix site safety problems before the inspector does',
    lead:
      'Take a photo, upload a video or connect a camera. SafeTrack AI marks only what is wrong or missing, and says what to do and which standard applies. It sends each problem to the person who fixes it. The problem closes only when an after photo shows it is gone.',
    benefits: [
      { title: 'Only problems, never noise', text: 'Boxes go on a worker without a hard hat, a spill with no cone, hot work with no extinguisher. People and hazards that are properly controlled get no box.' },
      { title: 'Fixed, and proven', text: 'Each problem gets an owner and a due date from its risk. The fix is closed with an after photo the detector checks again, and repeats become a root-cause CAPA.' },
      { title: 'Ready for the inspection', text: 'A readiness score per site, what to fix first, and a pre-inspection report with before and after photos of everything fixed.' }
    ],
    capabilities: [
      'Photos and short videos from a phone, plus live monitoring from phone and CCTV cameras',
      'Missing PPE: hard hat, high-visibility clothing, eye protection, gloves, masks; harness at height',
      'Hazards with missing controls: open excavations without barriers, spills and wet floors without cones, spoil at the edge',
      'Fire: fire and smoke alerts to supervisors at once, hot work without an extinguisher or next to gas cylinders, blocked extinguishers and exits',
      'People close to moving plant and forklifts, phone use at vehicles, people under suspended loads',
      'Optional AI second look that confirms doubtful findings and spots problems the detector does not know, always marked "to confirm"',
      'Fix list with owners, due dates, after-photo proof and supervisor override with a reason',
      'Readiness score per site, repeat problems and a pre-inspection PDF'
    ],
    steps: [
      { title: 'Check', text: 'Photo, video or camera; only problems are marked' },
      { title: 'Assign', text: 'Each problem gets an owner and a due date from its risk' },
      { title: 'Fix', text: 'Closed only when an after photo shows it is gone' },
      { title: 'Be ready', text: 'Readiness score and the pre-inspection report' }
    ],
    industries: ['construction', 'manufacturing', 'oil-and-gas', 'mining', 'chemical', 'healthcare'],
    related: ['ai-risk-assessment-software', 'lift-planning-software', 'permit-to-work-software'],
    note:
      'A camera only sees what is in the picture: it cannot check permits, training, gas levels or hidden faults. Findings the model is not yet reliable on are shown as "to confirm". It supports, and does not replace, an inspection by a competent person.',
    cta: { label: 'Open Site check', to: '/site-check' },
    faqs: [
      { q: 'Does it draw boxes on everything it sees?', a: 'No. It marks only problems. A worker in a hard hat and high-visibility clothing, or a wet floor with a warning cone, gets no box: the control is in place.' },
      { q: 'How is a fix proven?', a: 'The person fixing it takes an after photo of the same place. The detector checks it again and the problem closes only if it is no longer seen. The same photo as before is refused. A supervisor can close it with a written reason when the camera is wrong.' },
      { q: 'Can it use our existing CCTV?', a: 'Yes. Live monitoring works with phone cameras and CCTV streams and reports problems only, with alerts for fire, smoke and a person down.' },
      { q: 'How accurate is it?', a: 'Each kind of finding was measured on test pictures the model had not seen. Only kinds that passed are reported as found; the rest are shown as "to confirm" until there is enough evidence.' }
    ],
    keywords: ['AI site safety inspection', 'PPE detection software', 'construction safety camera AI', 'site inspection app', 'hazard detection from photos', 'inspection readiness', 'CCTV safety monitoring', 'fire hazard detection', 'safety violation detection', 'corrective action tracking']
  },
  {
    "video": {
      "id": "UPaHF7f334w",
      "title": "How to plan a crane lift in SafeTrackPro Global, start to finish",
      "note": "Recorded in the live app. The checks use the numbers you enter; they do not replace the crane maker's load chart or a competent person."
    },
    "slug": "lift-planning-software",
    "name": "Lift Planning & 3D Rigging",
    "summary": "Lift plans with 2D CAD and 3D rigging drawings, capacity checks along the slew, clash checks, permits and a phone screen for the lift day.",
    "title": "3D Lift Plan & Lift Planning Software | SafeTrack Pro",
    "description": "Crane lift planning software: 2D CAD and 3D rigging drawings, load chart checks along the slew, clash and ground checks, lifting permits and a lift-day phone app.",
    "h1": "Lift planning software with 3D lift plans, rigging and clash checks",
    "lead": "Plan every crane and lifting operation in one place: the load, the crane and its chart, the rigging, the ground and the site. The plan is drawn to scale in 2D and 3D, checked as you type, approved with a revision number and run on the day from a phone.",
    "benefits": [
      {
        "title": "See the lift before it happens",
        "text": "Side view CAD drawing, plan view and a 3D model you can rotate all the way round and play from pick to set-down, with clashes shown in red."
      },
      {
        "title": "Checks you can follow",
        "text": "Capacity, slings, ground, wind and power line distances are checked with the rule and source shown, and a stop is shown when a limit is passed."
      },
      {
        "title": "From plan to lift day",
        "text": "Permits, competence cards, approval with revisions, a QR code on the printed plan and a phone screen with a big STOP button that works with poor signal."
      }
    ],
    "capabilities": [
      "20 machine types: mobile, crawler, tower (hammerhead, luffing, self-erecting), pick-and-carry, spider, derrick, floating, gantry, telehandler, forklift, hoists and more",
      "Crane library: paste the maker's load chart; radius and boom length read the conservative way; front, side and rear charts",
      "Capacity checked every 2 degrees of the slew, with a boom deflection allowance",
      "Animated lift path with clash checks against obstacles, power lines, other cranes and the barriered area",
      "Outrigger pad load and crawler track pressure estimates, mat sizing and the 45 degree rule for drains and voids",
      "Sling angle factors, rigging and shackle checks, wind on large loads, power line minimum approach distances",
      "Lifting permits of every type, document templates, hazards with a risk matrix and 12 starting templates",
      "Lift day on a phone: checklist, wind and load-cell readings, connected devices, STOP and resume, offline queue",
      "Drawing set PDF (A4 / A3) with title block, revision and QR code to the live plan"
    ],
    "steps": [
      {
        "title": "Plan",
        "text": "Five questions or a template start the plan"
      },
      {
        "title": "Check",
        "text": "Capacity, path, ground and permits checked as you type"
      },
      {
        "title": "Approve",
        "text": "Approval makes Rev A, B, C with a printable drawing set"
      },
      {
        "title": "Lift",
        "text": "Run the day from a phone; anyone can stop the lift"
      }
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining",
      "manufacturing",
      "maritime",
      "chemical"
    ],
    "related": [
      "crane-load-chart-software",
      "permit-to-work-software",
      "ai-risk-assessment-software"
    ],
    "note": "Estimates and checks use the figures you enter. They do not replace the crane maker's load charts, outrigger loads or a competent person's judgement.",
    "cta": {
      "label": "How a lift plan works",
      "to": "/lift-planning-software/how-it-works"
    },
    "faqs": [
      {
        "q": "Does it include crane load charts?",
        "a": "You add your own cranes with the maker's load charts by pasting them from Excel, CSV or the maker's table, and a supervisor confirms each chart. We do not supply manufacturer charts; a made-up example crane is included for training only and cannot be used for an approved lift."
      },
      {
        "q": "Can I see the lift in 3D?",
        "a": "Yes. The 3D model is built from the same figures as the drawings. You can rotate it all the way round, look from below, play the lift from pick to set-down and jump to any clash."
      },
      {
        "q": "Does it work without signal on site?",
        "a": "The lift day phone screen keeps a copy of the plan on the phone. Readings, STOP and resume made without signal are saved with their time and sent when the connection is back. Starting and finishing the lift need a connection."
      },
      {
        "q": "Which standards does it refer to?",
        "a": "Each check names its basis. Examples are EN 13414-1 sling factors, EN 13000 wind on loads and OSHA 1926.1408 power line distances. The ASME B30 and BS 7121 parts are named for each machine. Your local law and the maker's manual come first."
      }
    ],
    "keywords": [
      "lift planning software",
      "crane lift plan software",
      "rigging diagram software",
      "3D lift planning",
      "critical lift plan",
      "lift plan template",
      "crane lift plan app",
      "rigging plan",
      "lifting operations software",
      "lift study software",
      "lift plan app",
      "lifting plan template",
      "critical lift checklist",
      "rigging calculator",
      "sling angle calculator",
      "crane lift plan template"
    ]
  },
  {
    video: { id: 'UPaHF7f334w', title: 'How to plan a crane lift in SafeTrackPro Global, start to finish', note: "Recorded in the live app. The checks use the numbers you enter; they do not replace the crane maker's load chart or a competent person." },
    slug: 'crane-load-chart-software',
    name: 'Crane Load Charts & Capacity',
    summary: 'Keep each crane\'s load charts once and check capacity at every radius, boom length and slew angle of the lift.',
    title: 'Crane Load Chart & Capacity Check Software | SafeTrack Pro',
    description:
      "Store each crane's load charts and check capacity at every radius, boom length and slew zone of a lift, with a capacity rose and boom deflection allowance.",
    h1: 'Crane load charts and capacity checked all the way round the slew',
    lead:
      'Paste the maker\'s chart once per crane and configuration. Every lift plan then reads the capacity for its boom length, radius and slew zone, and checks the whole slew, not just the pick and set-down.',
    benefits: [
      { title: 'Read the chart the safe way', text: 'A radius between two rows uses the next larger radius; a boom length between two columns uses the lower capacity of the two.' },
      { title: 'Every zone on the slew', text: 'Front, side and rear charts are applied as the load slews, checked every 2 degrees, with any over-capacity arc shown in red.' },
      { title: 'Charts you can trust', text: 'Each chart records its source and must be confirmed by a supervisor; any change to it clears the confirmation.' }
    ],
    capabilities: [
      'Crane library per company with configurations (counterweight, outriggers)',
      'Paste from Excel, CSV (comma or semicolon) or the maker\'s table',
      'All-round, front, side and rear charts with sector angles',
      'Heat-map table and capacity curves for each boom length',
      'Capacity rose and slew profile for each lift',
      'Boom deflection allowance added to the radius',
      'Made-up example crane for training, blocked from approval'
    ],
    steps: [
      { title: 'Add the crane', text: 'Paste the maker\'s chart' },
      { title: 'Confirm', text: 'A supervisor checks it against the original' },
      { title: 'Plan', text: 'Pick crane, configuration and boom length' },
      { title: 'Check', text: 'Capacity read along the whole slew' }
    ],
    industries: ['construction', 'oil-and-gas', 'mining', 'maritime'],
    related: ['lift-planning-software', 'permit-to-work-software'],
    note: 'We do not supply or alter manufacturer load charts. Always use the chart for the exact crane, configuration and duty.',
    cta: { label: 'How chart reading works', to: '/crane-load-chart-software/how-it-works' },
    faqs: [
      { q: 'How is capacity read between chart values?', a: 'Never by interpolating upwards. A radius between two rows uses the next larger radius, and a boom length between two columns uses the lower of the two neighbouring capacities. Beyond the chart there is no capacity.' },
      { q: 'What is the boom deflection allowance?', a: 'Booms bend under load, so the real radius is a little larger. The plan adds an allowance (3 % for telescopic and 2 % for lattice booms by default, editable) before reading the chart.' }
    ],
    keywords: ['crane load chart software', 'crane capacity calculator', 'load chart reader', 'crane slew zone capacity', 'over the rear capacity', 'crane chart digital', 'crane load chart calculator', 'crane capacity chart', 'load chart app']
  }
  ,
  {
    slug: 'bow-tie-software',
    name: 'Major Accident Hazards & Bow-Tie',
    summary: 'Live bow-ties whose barriers turn red when a safety-critical element fails its test or is bypassed.',
    title: 'Bow-Tie & Safety-Critical Element Software (Live) | SafeTrack',
    description:
      'Major accident hazard register with live bow-ties: threats, barriers, top event and consequences, linked to safety-critical element tests and open bypasses.',
    h1: 'Bow-tie software where the barriers show their real state',
    lead:
      'A bow-tie drawn once in a workshop and filed away cannot tell you that the relief valve failed its last test or that a gas detector is bypassed tonight. Here every hardware barrier is linked to the safety-critical elements behind it, so the bow-tie changes colour as tests and bypasses change.',
    benefits: [
      { title: 'Barriers from real data', text: 'A hardware barrier takes the worst state of its safety-critical elements: impaired when one is bypassed or failed its last test, degraded when a test is overdue.' },
      { title: 'Performance standards you can test', text: 'Each safety-critical element has its performance standard and test interval. Pass and fail results build its history.' },
      { title: 'Seen where work is planned', text: 'A major hazard with an impaired barrier goes red on the Today board, next to the permits for the same day.' }
    ],
    capabilities: [
      'Major accident hazard register by site and area',
      'Bow-tie per hazard: threats, prevention barriers, top event, mitigation barriers and consequences',
      'Safety-critical element register with tag, group (ESD, relief valves, fire and gas, deluge and more), performance standard and test interval',
      'Test records with pass or fail; a failed or overdue test changes the barrier state',
      'Open bypasses on the same tag mark the element, and every barrier that uses it, as impaired',
      'People and procedure barriers need a review at least once a year',
      'Today board alerts for impaired major hazards and overdue tests'
    ],
    steps: [
      { title: 'List', text: 'Major accident hazards and their safety-critical elements' },
      { title: 'Draw', text: 'Threats, barriers and consequences around the top event' },
      { title: 'Test', text: 'Record tests against each performance standard' },
      { title: 'Watch', text: 'Failed tests and bypasses turn the bow-tie red' }
    ],
    industries: ['oil-and-gas', 'chemical', 'mining'],
    related: ['hazop-pha-software', 'management-of-change-software', 'simops-management-software'],
    note:
      'The bow-tie shows the state of the records entered: tests, bypasses and reviews. It does not replace your safety case, your process safety engineers or a competent person\'s judgement about whether a barrier will work.',
    faqs: [
      { q: 'What makes a barrier impaired?', a: 'A hardware barrier is impaired when one of its safety-critical elements is bypassed or failed its last test. It is degraded when a test is overdue or the element has never been tested. A people or procedure barrier is degraded when its yearly review is missing.' },
      { q: 'Where do bypasses come from?', a: 'From the oil and gas bypass register in the same workspace. An open bypass with the same equipment tag as a safety-critical element marks that element as impaired until the bypass is removed.' },
      { q: 'Can we enter our existing bow-ties?', a: 'Yes. Type in the threats, barriers and consequences from your existing studies and link each hardware barrier to its safety-critical elements.' }
    ],
    keywords: ['bow-tie software', 'bowtie risk assessment software', 'major accident hazard register', 'safety critical elements', 'performance standards SCE', 'barrier management software', 'process safety barrier health', 'MAH register']
  },
  {
    slug: 'hazop-pha-software',
    name: 'HAZOP & PHA Tracking',
    summary: 'HAZOP and process hazard analysis studies with risk ranking, actions to CAPA and revalidation dates.',
    title: 'HAZOP & PHA Tracking Software with Revalidation | SafeTrack',
    description:
      'Track HAZOP and PHA studies: nodes, deviations, causes, safeguards, risk ranking, recommendations sent to CAPA, and revalidation within 5 years.',
    h1: 'HAZOP and PHA studies that do not end in a forgotten spreadsheet',
    lead:
      'The study is only as good as the recommendations that get closed. Record each study and its worksheet rows, rank the risk, send recommendations to the corrective action tracker and see when the study is due for revalidation.',
    benefits: [
      { title: 'Recommendations closed, not filed', text: 'Each worksheet recommendation becomes a tracked corrective action with an owner and a due date.' },
      { title: 'Revalidation never missed', text: 'Revalidation is due at most 5 years after the study. Overdue studies show on the Today board.' },
      { title: 'Risk you can sort', text: 'Severity times likelihood on every row, so the high-risk deviations are reviewed first.' }
    ],
    capabilities: [
      'Studies by method (HAZOP, HAZID, What-if, LOPA, checklist), unit and date',
      'Worksheet rows: node, deviation, causes, consequences, safeguards, recommendation',
      'Risk ranking: severity x likelihood (15 and above high, 8 and above medium)',
      'Recommendations sent to CAPA with the study and row as the source',
      'Revalidation date, at most 5 years after the study (OSHA PSM 1910.119(e)(6) requires at least every 5 years)',
      'Open recommendations and overdue revalidations on the Today board'
    ],
    industries: ['oil-and-gas', 'chemical', 'manufacturing'],
    related: ['bow-tie-software', 'capa-software', 'management-of-change-software'],
    note:
      'SafeTrack records and tracks the study. The study itself must still be led by a competent facilitator with the right team.',
    faqs: [
      { q: 'How often must a PHA be revalidated?', a: 'Under OSHA Process Safety Management (29 CFR 1910.119(e)(6)) at least every 5 years. SafeTrack sets the due date to 5 years after the study by default and does not allow a longer period; you can set a shorter one.' },
      { q: 'Can we import an existing study?', a: 'You can enter the study and its rows. Each recommendation you add can be sent to CAPA so it is tracked to closure.' }
    ],
    keywords: ['HAZOP software', 'PHA software', 'process hazard analysis tracking', 'HAZOP recommendations tracking', 'PHA revalidation', 'HAZOP worksheet', 'process safety management software', 'PSM software']
  },
  {
    slug: 'methane-ldar-flaring-software',
    name: 'Methane, LDAR & Flaring',
    summary: 'Leak surveys and repairs with company deadlines, and flaring and venting volumes turned into CO2e for the GHG inventory.',
    title: 'Methane LDAR & Flaring Emissions Software | SafeTrack Pro',
    description:
      'LDAR surveys, leak repair deadlines and delay of repair, flaring and venting logs converted to methane and CO2e and sent to your scope 1 GHG inventory.',
    h1: 'Methane leaks, flaring and venting in one place, feeding your GHG inventory',
    lead:
      'Record leak detection surveys and every leak found, track the repair against the deadline your company follows, and log flared and vented gas. Volumes are turned into methane, CO2 and CO2e with the factors shown, and one click sends them to the scope 1 inventory.',
    benefits: [
      { title: 'Every leak tracked to repair', text: 'Each leak has its tag, method and size, a repair deadline from your company settings and a late alert on the Today board.' },
      { title: 'Delay of repair, controlled', text: 'Only a supervisor can delay a repair, with a written reason and a new date.' },
      { title: 'Flaring you can explain', text: 'Calculations show the factors used: methane density, CO2 from combustion, the flare efficiency you set and the global warming potential.' }
    ],
    capabilities: [
      'LDAR surveys with method (for example OGI camera or Method 21), area and components checked',
      'Leak register with first attempt and final repair deadlines from your company settings, with their source',
      'Delay of repair by a supervisor only, with a reason of at least 10 characters and a date',
      'Flaring and venting log by month and source',
      'CH4 and CO2 from volumes: 0.6785 kg CH4 per Sm3, 1.861 kg CO2 per Sm3 of CH4 burnt, GWP 28 (IPCC AR5); flare efficiency 98 % by default and editable',
      'OGMP 2.0 reporting level (1 to 5) recorded per source',
      'Send to the GHG inventory as scope 1 entries with an audit log; refused if already sent or the year is locked'
    ],
    industries: ['oil-and-gas', 'chemical', 'mining'],
    related: ['esg-reporting-software', 'environmental-monitoring-software', 'bow-tie-software'],
    note:
      'Repair deadlines are not assumed: you enter the deadlines your regulator or company standard sets, with the source. Factors are defaults you can change when your own measurements or rules differ.',
    faqs: [
      { q: 'Which repair deadlines does it use?', a: 'The ones you set in company settings, with their source (for example your national rule or company standard). SafeTrack does not assume a deadline, because they differ between countries and permits.' },
      { q: 'Why is flare efficiency editable?', a: 'Real flare efficiency depends on design, wind and gas. 98 % is a common default; if you have measured or regulator-set values, use them.' },
      { q: 'Does it double count when we send to the inventory?', a: 'No. Each flaring record can be sent once. A second attempt is refused, and so is sending into a year that has been locked after reporting.' }
    ],
    keywords: ['LDAR software', 'leak detection and repair software', 'methane emissions software', 'flaring emissions calculation', 'venting emissions', 'OGMP 2.0', 'methane reporting oil and gas', 'GHG scope 1 flaring']
  },
  {
    slug: 'esg-reporting-software',
    name: 'ESG Reporting & ESRS XBRL',
    summary: 'ESG reports with versions, four-eyes approval and a tamper-evident log, framework crosswalk and an ESRS inline XBRL file.',
    title: 'ESG Reporting Software with ESRS iXBRL & Audit Trail | SafeTrack',
    description:
      'ESG reporting with approval, frozen versions, hash-chained change log, GRI / IFRS S2 / ESRS / TCFD / SASB crosswalk, ESRS inline XBRL, climate projections and decarbonisation planning.',
    h1: 'ESG reporting an auditor can follow from number to source',
    lead:
      'Every number in the report can be traced: who entered it, who changed it, which version was approved and by whom. The approved version is frozen with a fingerprint, the year is locked, and the same figures can be exported as an ESRS inline XBRL file.',
    benefits: [
      { title: 'Traceable', text: 'A change log for ESG data, GHG entries and safety figures, chained with SHA-256 so a removed or edited entry shows.' },
      { title: 'Approved and frozen', text: 'Draft, review, approval and publication. The person who submits cannot approve when another approver exists; publishing locks that year.' },
      { title: 'One data set, many frameworks', text: 'Each metric shows where it fits in GRI, IFRS S2, ESRS, TCFD and SASB, marked full or partial.' }
    ],
    capabilities: [
      'Report versions with snapshot and SHA-256 fingerprint; restatements are new versions with a reason',
      'Four-eyes approval; data checks must pass or be explained in a note',
      'Change log protected in the database against edits and deletion',
      'Framework crosswalk: GRI, IFRS S2, ESRS, TCFD and SASB by industry',
      'ESRS inline XBRL file using EFRAG taxonomy concepts, tested with an open-source XBRL validator',
      'Climate projections from CMIP6 models (via Open-Meteo) for your sites: 1995-2014 against the 2030s and 2040s',
      'Double materiality assessment and a decarbonisation planner with abatement cost, NPV and payback',
      'Safety data (incidents, outcomes, hours) changes logged in the same audit trail',
      'Evidence from location checks: water and air quality at your sites, field tests and the ESRS / GRI topics each one supports',
      'ESRS disclosure checklist: the requirements of each material topic, with what your figures and records already cover',
      'Scope 2 both ways: location-based and market-based from your contracts, certificates and residual mix, with quality checks',
      'Scope 3 by the 15 GHG Protocol categories, with supplier data requests by link and data quality scores',
      'Emissions bridge (what changed from last year, by source) and intensity per hour worked, revenue or tonne produced',
      'Reconciliation of recorded fuel, electricity, hours and waste against invoices, payroll and manifests, with tolerance and explanations',
      'Every data warning has a one-click fix; year-on-year changes are explained and printed in the report',
      'AI-written narrative you preview and edit; it stays marked as a draft until an approver approves it',
      'CSV bulk import with row checks, missing-month report, evidence files on each reading and monthly reminders to figure owners',
      'Section sign-off, version compare, approval record with verification code, and a read-only board view',
      'Base-year recalculation check and emission factor changes shown with their impact before you restate',
      'XBRL from the approved version with a structural validation report for your filing agent',
      'Read electricity, gas, fuel and water bills with AI; a person checks every figure before it is saved',
      'Auditor access: a read-only link to a frozen version with the records behind each figure, questions, sample requests and findings',
      'Public ESG page of a published version with a QR code, the materiality heatmap and a fingerprint check',
      'Carbon cost scenarios from your own price paths, with the cost saved by your plan and the share of EBITDA',
      'Target tracking against actual emissions, with a what-if for falling short'
    ],
    industries: ['mining', 'construction', 'manufacturing', 'oil-and-gas', 'chemical'],
    related: ['csrd-esrs-reporting-software', 'scope-3-emissions-software', 'environmental-monitoring-software', 'satellite-environmental-monitoring'],
    note:
      'The XBRL file is a draft for your reporting and assurance process: tag completeness and filing rules must be checked by your auditor or filing agent. Carbon prices used in the planner are the ones you enter, with their source.',
    faqs: [
      { q: 'Is the XBRL file ready to file?', a: 'It is an inline XBRL draft tagged with ESRS taxonomy concepts and checked with an open-source validator. Your auditor or filing agent must review completeness and the filing rules that apply to you.' },
      { q: 'What stops someone editing a published number?', a: 'Publishing locks the year\'s GHG entries and ESG data. Changes need a restatement, which is a new version with a reason. The change log cannot be edited or deleted, and each entry is chained to the previous one.' },
      { q: 'Where do the climate projections come from?', a: 'From CMIP6 climate models through the Open-Meteo climate service, compared for 1995-2014 against the 2030s and 2040s. The source and licence are shown on the page.' },
      { q: 'Can our auditor check the figures in SafeTrack?', a: 'Yes. Give the auditor a read-only link to a frozen version. They see the figures, open the records behind each one, and send questions, sample requests and findings that you answer in the app. Every step is in the change log.' },
      { q: 'Is the public ESG page an assurance opinion?', a: 'No. It shows the figures of your published version and checks that they match the approved fingerprint. It says so on the page. Assurance comes from your auditor.' }
    ],
    keywords: ['ESG reporting software', 'ESRS XBRL', 'ESG assurance software', 'investor ESG page', 'CSRD reporting software', 'iXBRL ESG', 'ESG audit trail', 'double materiality assessment tool', 'IFRS S2 reporting', 'GRI reporting software', 'decarbonisation planning', 'climate risk projection', 'carbon accounting software', 'GRI reporting', 'scope 1 2 3 emissions', 'sustainability reporting software']
  },
  {
    slug: 'scope-3-emissions-software',
    name: 'Scope 3 & Carbon Accounting',
    summary: 'Scope 1, 2 and 3 in one inventory: the 15 Scope 3 categories, supplier data by link, market-based Scope 2 and bills read by AI.',
    title: 'Scope 3 Emissions & Carbon Accounting Software | SafeTrack Pro',
    description: 'Carbon accounting for Scopes 1, 2 and 3: the 15 GHG Protocol Scope 3 categories, supplier emissions by link, location- and market-based Scope 2 and AI bill reading.',
    h1: 'Carbon accounting that reaches your suppliers',
    lead: 'Keep Scope 1, 2 and 3 in one inventory with the factor and source of every line. Screen the 15 Scope 3 categories and ask suppliers for their figures through a link. Report Scope 2 both ways and read utility bills in seconds. A person confirms every number.',
    benefits: [
      { title: 'All 15 categories screened', text: 'Mark each GHG Protocol Scope 3 category relevant or not, with the reason for every exclusion, the method used and a data quality score.' },
      { title: 'Supplier data, not just averages', text: 'Suppliers answer a short form by link: their Scope 1 and 2, the share allocated to you, renewable electricity and targets. You accept or reject each answer.' },
      { title: 'Scope 2 both ways', text: 'Location-based from grid factors and market-based from your contracts, certificates and residual mix, with the GHG Protocol quality checks.' }
    ],
    capabilities: [
      'GHG inventory by month and site with the factor, its source and who entered it; the factor is copied so later changes do not alter past figures',
      'Scope 3 by the 15 GHG Protocol categories: screening, method (supplier-specific, hybrid, average-data, spend-based) and data quality 1 to 5',
      'Supplier data requests by e-mail link (60 days, no account); accepted answers become supplier-specific category 1 lines',
      'Market-based Scope 2: power purchase agreements, green tariffs, energy attribute certificates and supplier factors, with vintage and evidence checks',
      'Read electricity, gas, fuel and water bills (PDF) with AI; nothing is saved until a person checks it',
      'Emissions bridge by source and intensity per hour worked, revenue or production',
      'Target tracking with a straight target line, actual emissions each year and a what-if for falling short',
      'Year lock when the ESG report is published; corrections only as a restatement'
    ],
    industries: ['mining', 'construction', 'manufacturing', 'oil-and-gas', 'chemical'],
    related: ['esg-reporting-software', 'csrd-esrs-reporting-software', 'methane-ldar-flaring-software'],
    note: 'Emission factors are the ones you choose or enter, with their source. Supplier figures are what the supplier reports; you decide whether to accept them.',
    faqs: [
      { q: 'Do suppliers need a SafeTrack account?', a: 'No. They get a link by e-mail that works for 60 days, answer once, and their answer goes only to you. You review it before anything enters your inventory.' },
      { q: 'What is the difference between location-based and market-based Scope 2?', a: 'Location-based uses the average emission factor of the grid where you use the electricity. Market-based uses what you bought: contracts, green tariffs and certificates, and the residual mix for the rest. ESRS E1-6 asks for both.' },
      { q: 'Does the AI save bill figures by itself?', a: 'No. It reads the period and quantity from the bill text and shows them to you. You correct anything wrong and press Save. Scanned images without text need typing in.' },
      { q: 'Which Scope 3 categories are there?', a: 'The 15 categories of the GHG Protocol Corporate Value Chain (Scope 3) Standard, from purchased goods and services to investments. You screen each one and give the reason for any you exclude.' }
    ],
    keywords: ['scope 3 emissions software', 'carbon accounting software', 'scope 3 categories', 'supplier emissions data', 'market-based scope 2', 'location-based scope 2', 'GHG inventory software', 'utility bill carbon', 'GHG Protocol scope 3', 'supplier engagement carbon']
  },
  {
    slug: 'csrd-esrs-reporting-software',
    name: 'CSRD / ESRS Reporting',
    summary: 'ESRS disclosure checklist from your double materiality, ESRS inline XBRL, auditor access and a public page of the published version.',
    title: 'CSRD & ESRS Reporting Software with Auditor Access | SafeTrack Pro',
    description: 'CSRD reporting: double materiality, the ESRS disclosure checklist for your material topics, approval with a tamper-evident log, ESRS inline XBRL and auditor access.',
    h1: 'From double materiality to an auditor-ready ESRS report',
    lead: 'Score your topics once and see exactly which ESRS disclosure requirements apply, which your figures and records already cover and what still has to be written. Approve and freeze the version, give your auditor a read-only link, and share the published figures on a public page.',
    benefits: [
      { title: 'Know what to report', text: 'ESRS 2 is always listed; each topical standard appears as required when the topic is material, with every disclosure requirement by code.' },
      { title: 'Built for limited assurance', text: 'The auditor opens a frozen version, sees the records behind each figure and raises questions, sample requests and findings in one place.' },
      { title: 'Nothing changes after approval', text: 'Approved versions are fingerprinted, the year is locked and the change log is chained, so any edit shows.' }
    ],
    capabilities: [
      'Double materiality assessment with the score basis (management assessment, stakeholder input or both) and a heatmap in the report',
      'ESRS disclosure checklist for ESRS 2 and E1 to G1, with evidence status (figures, records, to write), owner and reasons for omissions',
      'Draft, review, four-eyes approval and publication; restatements as new versions with a reason',
      'ESRS inline XBRL file using EFRAG taxonomy concepts, checked with an open-source XBRL validator',
      'Auditor access by link (90 days): figures, records behind each figure, questions, sample requests and findings with your answers',
      'Public ESG page of a published version with a QR code and a fingerprint check',
      'Climate: CMIP6 projections for your sites and carbon cost scenarios from your own price paths (ESRS E1-9 / IFRS S2)',
      'Scope 1, 2 (location- and market-based) and 3 by category from the same inventory'
    ],
    industries: ['mining', 'construction', 'manufacturing', 'oil-and-gas', 'chemical'],
    related: ['esg-reporting-software', 'scope-3-emissions-software', 'compliance-management-software'],
    note: 'The checklist lists ESRS Set 1 disclosure requirements by code and title. Check the full ESRS text, the EFRAG implementation guidance and your national rules before you publish; assurance is given by your auditor.',
    faqs: [
      { q: 'Does it tell us which ESRS disclosures apply?', a: 'Yes, from your double materiality assessment. ESRS 2 is always required; a topical standard is listed as required when its topic is material. For climate, the page reminds you that a detailed explanation is needed if you conclude it is not material.' },
      { q: 'How does the auditor work with it?', a: 'You send a read-only link to a frozen version. The auditor sees the figures, opens the records behind each one and sends questions, sample requests or findings. You answer in the app and everything is logged.' },
      { q: 'Is SafeTrack an assurance provider?', a: 'No. SafeTrack helps you prepare, approve and evidence the report. Assurance is given by your independent auditor.' }
    ],
    keywords: ['CSRD reporting software', 'ESRS reporting software', 'ESRS disclosure requirements', 'double materiality software', 'limited assurance ESG', 'ESRS checklist', 'CSRD compliance tool', 'ESRS E1', 'sustainability statement software', 'ESG auditor portal']
  },
  {
    slug: 'satellite-environmental-monitoring',
    name: 'Satellite Site Monitoring & InSAR',
    summary: 'Satellite checks of your sites: land change year by year, flood-risk forecasts, ground movement rates by InSAR, protected areas nearby, methane and oil slick screening, flares.',
    title: 'Satellite Site Monitoring, InSAR, Flood Risk & Methane | SafeTrack Pro',
    description:
      'Monitor sites from space: land change since 2020, rain and flood-risk forecasts for pits and tailings, and InSAR ground movement in mm/year at tanks and quay walls. Also protected areas nearby, methane and oil slick screening, and flare records.',
    h1: 'Satellite monitoring for sites, tailings and ground movement',
    lead:
      'Draw your site boundary once. Satellites then check it for land disturbance outside the permitted area, flooding, active fires nearby, tailings pond growth and ground movement. Anything worth acting on becomes an alert, which you can turn into a corrective action.',
    benefits: [
      { title: 'See beyond the fence', text: 'Land disturbance outside your boundary, flooding seen by radar through clouds and fires detected nearby are reported with the date and the image.' },
      { title: 'Tailings in view', text: 'A tailings register with consequence class, engineer of record and dam safety review dates, plus pond area from radar compared with previous checks.' },
      { title: 'Ground movement with its noise shown', text: 'InSAR from Sentinel-1 shows movement in millimetres with the noise level, and alerts only above both a fixed limit and twice the noise.' },
      { title: 'Rain turned into a flood-risk level', text: 'The rain forecast for the next 3 days becomes the water reaching your pit or pond. It is compared with the spare storage your engineer enters. You see the actions for a tailings dam, a pit or a construction site.' },
      { title: 'Movement rates at the structures that matter', text: 'Place points on tanks, quay walls or embankment sections and get a rate in mm/year with its uncertainty, worked out from the radar already processed.' },
      { title: 'Nature and emissions next to the site', text: 'Protected areas within 10 km with distance, overlap and new disturbance nearby; methane and oil slick screening marked "possible: verify"; flares logged as flaring, not fires.' }
    ],
    capabilities: [
      'Land cover change from Sentinel-2 (cloud-masked median of clear images), with disturbance outside the boundary from 1 ha',
      'Flooding from Sentinel-1 radar, compared with the same days last year',
      'Active fires from NASA FIRMS, closest fires flagged red within 1 km',
      'Tailings register: consequence class, raise method, engineer of record, dam safety review dates; pond area alerts',
      'InSAR ground movement through ASF HyP3 processing of Sentinel-1 pairs, with ramp removal and a noise estimate',
      'Rain and flood-risk forecast every 2.5 hours, with rain for 24 h, 48 h, 3 and 7 days. See the water reaching the pit or pond against the storage you enter, the nearest modelled river against its last 3 years, and the tailings pond size',
      'Ground movement rate in mm/year with its standard error, from a chain of Sentinel-1 burst pairs (about 20 m), back-filled 6 months. Set measurement points for tanks, quay walls, embankments and foundations',
      'Protected areas within 10 km from OpenStreetMap (national parks, forest and nature reserves, Ramsar sites), plus areas you upload. See overlap and newly disturbed land nearby, as evidence for GRI 304-1 and ESRS E4',
      'Methane super-emitter screening with Sentinel-2 shortwave infrared, with quality checks against haze and surface change',
      'Possible oil slicks from Sentinel-1 radar on the water around ports and terminals, with the wind at the time of the pass',
      'Flare records from NASA FIRMS at the flares you confirm, with alerts for emergency flares and unusual intensity',
      'The same season every year since 2020: picture, land classes, year-on-year change and any two years compared',
      'Commercial scene search for higher-resolution images when you need a closer look',
      'Alerts to the Today board and to CAPA',
      'Analysis views: risk points for all sites, change by site, land-cover mix, and month-to-month and year-on-year differences. Compare inside with outside the boundary and water with last year. See flood-risk days, alerts by site and response time, and movement rates with uncertainty',
      'Opens inside Environmental and from the Mining, Oil & Gas, Construction and General Industry workspaces'
    ],
    industries: ['mining', 'oil-and-gas', 'construction', 'chemical'],
    related: ['air-water-quality-monitoring-software', 'esg-reporting-software', 'environmental-monitoring-software', 'mining-critical-controls'],
    note:
      'Satellites see a site every few days, not all the time, and clouds block optical images. InSAR measures movement along the satellite\'s line of sight and can miss fast or local movement. It supports, and never replaces, your instruments, inspections and the engineer of record.',
    faqs: [
      { q: 'Which satellites are used?', a: 'Copernicus Sentinel-2 for land, Sentinel-1 radar for water and ground movement, and NASA FIRMS for active fires. Higher-resolution commercial scenes can be searched when needed.' },
      { q: 'How accurate is the ground movement?', a: 'Each result shows how much of the area gave a reliable signal and the noise in millimetres. Movement is shown only above 5 mm or twice the noise, and alerts only above 15 mm or twice the noise, whichever is larger.' },
      { q: 'Does it replace tailings monitoring instruments?', a: 'No. It adds a wide-area view between inspections. Piezometers, survey prisms, inspections and the engineer of record remain the main controls.' },
      { q: 'Can it find methane leaks?', a: 'It screens for very large plumes only: Sentinel-2 sees sources of the order of a tonne of methane an hour or more. Results are marked "possible plume: verify" and point a leak survey to the spot. It is not an emissions inventory.' },
      { q: 'How is the flood risk worked out?', a: 'Forecast rain times the catchment area and a runoff coefficient, minus pumping, compared with the spare storage you enter. It also uses heavy-rain levels, the tailings pond size and the nearest modelled river. It is a screening estimate, not a dam-safety or dewatering design.' }
    ],
    keywords: ['satellite flood risk forecast', 'tailings rainfall forecast', 'InSAR mm per year', 'tank settlement monitoring', 'quay wall monitoring', 'protected area proximity', 'methane satellite screening', 'oil slick detection radar', 'flare monitoring satellite', 'satellite site monitoring', 'satellite monitoring analytics', 'InSAR monitoring', 'tailings dam monitoring', 'Sentinel-2 land change', 'flood detection satellite', 'FIRMS fire alerts', 'mine site satellite monitoring', 'ground deformation monitoring', 'GISTM tailings register', 'satellite monitoring mine site', 'InSAR ground movement', 'tailings dam monitoring satellite']
  },
  {
    slug: 'air-water-quality-monitoring-software',
    name: 'Air & Water Quality Location Check',
    summary: 'Water and air quality at any point: your phone\'s location, a site or a map click. Satellites, ground stations, forecast, field tests and ESG impact.',
    title: 'Air & Water Quality Monitoring by Location | SafeTrack Pro',
    description:
      'Check water quality (chlorophyll, turbidity) and air quality (PM2.5 against WHO, NO2, dust forecast, fires) at your location from satellites and ground stations. Field tests, watched points, CAPA and ESG impact.',
    h1: 'Water and air quality wherever you stand',
    lead:
      'Press "Use my location" on site, pick a satellite site or click the map. For the water around you, the check reads Sentinel-2. For the air, it reads Sentinel-5P, nearby ground stations and the air forecast. It tells you what stands out, where to take a sample, and what it means for outdoor work and your ESG report.',
    benefits: [
      { title: 'Air now, with work advice', text: 'The worse of measured PM2.5 and today\'s model forecast, the days above the WHO 24-hour guideline at the nearest stations, desert dust and fires upwind, with advice for outdoor workers.' },
      { title: 'Water you can act on', text: 'Chlorophyll (algae) and turbidity (sediment) maps, the last 12 months, rain that explains runoff, and the exact points to sample: hotspots and a clear reference.' },
      { title: 'Evidence for ESG', text: 'Each check shows which ESRS and GRI topics it supports, with a sentence for your report. Field and laboratory tests sit next to the satellite result, and the ESG materiality page picks it up.' }
    ],
    capabilities: [
      'Water: Sentinel-2 chlorophyll (NDCI) and turbidity (NDTI) indicators of the water around a point, against the same weeks last year',
      '12-month water and air trends, bloom seasons and haze seasons named',
      'Air: Sentinel-5P nitrogen dioxide, sulphur dioxide, carbon monoxide, formaldehyde and haze, here against the surrounding 60 km',
      'Ground stations within 25 km: daily averages against the WHO 2021 guidelines',
      'Air quality forecast for the coming days with outdoor-work advice; prevailing wind and fire hotspots upwind',
      'Field and laboratory tests against WHO drinking-water and air guideline values, with alerts when a result is outside',
      'Watched points re-checked every 7, 14 or 30 days, with an alert when they get worse',
      'Corrective action (CAPA) from a check, PDF report, and an Analysis & ESG view across all points'
    ],
    industries: ['mining', 'oil-and-gas', 'construction', 'chemical'],
    related: ['satellite-environmental-monitoring', 'environmental-monitoring-software', 'esg-reporting-software'],
    note:
      'Satellite and model values are indicators that show hotspots and changes. They are not laboratory results or readings from a calibrated monitor, which remain the evidence for permits and drinking water. Air near your site is context for your impacts, not your own emissions.',
    faqs: [
      { q: 'Can I check the air and water where I am standing?', a: 'Yes. Press "Use my location" and allow location in the browser. You can also choose one of your satellite sites or click any point on the map.' },
      { q: 'Where do the numbers come from?', a: 'Copernicus Sentinel-2 for water, Copernicus Sentinel-5P for gases and haze, public ground stations shared through OpenAQ, the Copernicus atmosphere model forecast, weather models and NASA FIRMS fires. Each result names its sources.' },
      { q: 'Does it replace water sampling or air monitors?', a: 'No. It shows where and when to look. Record your field and laboratory results next to the check: they are the evidence.' },
      { q: 'How does it help with ESG reporting?', a: 'Each check lists the topics it supports, such as pollution, water, biodiversity, own workforce and affected communities, with the ESRS and GRI references, and feeds the ESG materiality evidence.' }
    ],
    keywords: ['air quality monitoring software', 'water quality monitoring software', 'air quality at my location', 'satellite water quality', 'chlorophyll turbidity satellite', 'PM2.5 WHO guideline', 'Sentinel-5P NO2', 'dust forecast outdoor work', 'environmental monitoring ESG', 'ESRS E2 pollution evidence', 'GRI 303 water', 'air quality monitoring app', 'water quality testing log', 'PM2.5 monitoring site', 'effluent monitoring']
  },
  {
    slug: 'construction-site-diary-software',
    name: 'Construction Site Diary & Site Controls',
    summary: 'Signed daily site diary filled from the day\'s records, plus falls, permit to dig, traffic, silica, vibration and subcontractor scores.',
    title: 'Construction Site Diary App & Safety Controls | SafeTrack Pro',
    description:
      'Daily site diary prefilled from sign-ins, permits, toolbox talks and weather, signed with a fingerprint; falls, permit to dig, silica Table 1, hand-arm vibration and subcontractor scorecards.',
    h1: 'A site diary that fills itself and cannot be changed afterwards',
    lead:
      'The diary for each site and day starts from what already happened: who signed in, which permits ran, the toolbox talk, incidents, excavation checks and the weather. You add notes and photos, sign it, and any later addition is chained to the signed version.',
    benefits: [
      { title: 'Diary from real records', text: 'Workforce by company, visitors, permits, talks, incidents and weather come in automatically, so the diary matches the rest of the system.' },
      { title: 'Signed and provable', text: 'Signing fingerprints the content and the photos. Later additions are chained addenda, and a printed PDF can be checked.' },
      { title: 'The controls that kill on sites', text: 'Openings and edge protection checks, rescue plans, permit to dig with power line clearances, traffic plans, silica and vibration exposure.' }
    ],
    capabilities: [
      'Daily site diary per site, prefilled, signed with SHA-256 over text and photos, chained addenda and PDF',
      'Falls: openings register with 12-hour checks, rescue plans with drills; red alert when work at height runs without an active rescue plan',
      'Permit to dig with power line clearances (OSHA 1926.1408 Table A); cannot be issued while problems remain',
      'Silica: OSHA 1926.1153 Table 1 tasks, controls and respirator days per worker, with medical surveillance prompts',
      'Hand-arm vibration: daily A(8) against 2.5 and 5 m/s2 action and limit values, from the tool vibration values on your equipment',
      'Subcontractor scorecard: inductions, documents, sign-out, approval and events',
      'Project KPIs from incidents, hours, training, observations and signed diaries'
    ],
    industries: ['construction'],
    related: ['permit-to-work-software', 'lift-planning-software', 'site-check-software'],
    note:
      'Exposure figures use the task times and tool vibration values you record. They support, and do not replace, measurement by a competent person and your local exposure rules.',
    faqs: [
      { q: 'Can a signed diary be edited?', a: 'No. After signing, changes are added as addenda, each chained to the one before. The fingerprint shows if the content or a photo was changed.' },
      { q: 'Where does the vibration magnitude come from?', a: 'From the tool\'s entry in the equipment register, with its source (for example the maker\'s declared value or a measurement). Each use copies the value, so later edits do not change past results.' }
    ],
    keywords: ['construction site diary app', 'daily site report software', 'site diary software', 'silica exposure control plan', 'hand arm vibration calculator', 'permit to dig', 'fall protection management', 'subcontractor safety scorecard', 'construction safety KPIs']
  },
  {
    slug: 'first-aid-management-software',
    name: 'First Aid Management',
    summary: 'How many first aiders you need, who is on site now, kits and AED checks, a help button and a private treatment log.',
    title: 'First Aid Management Software & Treatment Log | SafeTrack Pro',
    description:
      'First aid needs assessment, first aiders on site now, and kit and AED checks. A help request alerts first aiders. Includes a private treatment log with recordable checks, and first aid guides.',
    h1: 'First aid that knows who is on site and where the kit is',
    lead:
      'Work out how many first aiders each site needs, and see which trained first aiders are signed in right now. Keep kits and defibrillators checked, and call for help from a phone. Record every treatment privately, with a prompt when a case may need to become an incident.',
    benefits: [
      { title: 'Cover you can see', text: 'First aiders come from the competence matrix, with in-date certificates, and site sign-in shows who is on site now.' },
      { title: 'Help in seconds', text: 'A help request alerts first aiders and supervisors at once with the location.' },
      { title: 'Treatment kept private', text: 'The log is visible to staff and in-date first aiders only, and flags cases beyond first aid so the incident is raised.' }
    ],
    capabilities: [
      'Needs assessment using the HSE (UK) L74 suggested numbers, with a note when the hospital is more than 4 minutes away (OSHA 1910.151)',
      'First aiders from the competence matrix, including contractor workers; on site now from site sign-in',
      'First aid kits and AEDs as equipment with checklists and due dates',
      'Help request from a phone that alerts first aiders and staff',
      'Private treatment log; treatments outside the OSHA 1904.7 first aid list, or a doctor or ambulance, prompt "raise incident"',
      'Short first aid guides based on IFRC 2020 and ERC 2021 guidance'
    ],
    industries: ['construction', 'manufacturing', 'mining', 'oil-and-gas', 'education', 'healthcare'],
    related: ['incident-reporting-software', 'workforce-management-software', 'safety-inspection-software'],
    note:
      'SafeTrack Pro is not an emergency service. In an emergency call your local emergency number first. The guides are reminders for trained first aiders, not a replacement for training.',
    faqs: [
      { q: 'How is the number of first aiders worked out?', a: 'From the HSE (UK) L74 suggested numbers for your risk level and headcount. Your own assessment and local law can require more.' },
      { q: 'Who can see the treatment log?', a: 'Supervisors and managers, and first aiders whose certificate is in date. It is health information and is not shared outside your company.' }
    ],
    keywords: ['first aid management software', 'first aid log app', 'first aid needs assessment', 'first aider register', 'AED check app', 'first aid kit inspection', 'workplace first aid', 'first aid treatment record']
  },
  {
    "slug": "site-induction-software",
    "name": "Site Induction App",
    "summary": "Workers do the site induction on their phone, in their own language, answer a short quiz and sign before their first day.",
    "title": "Online Site Induction App with Quiz & Sign-off | SafeTrack Pro",
    "description": "Online site induction on the worker's phone: site rules, a quiz with a pass mark, typed signature, safety card check and a gate that refuses the uninducted.",
    "h1": "Site inductions done on the phone, in the worker's language, before day one",
    "lead": "Print one QR code. Workers open the induction on their phone, read it in their own language, answer the questions and sign. Passing updates the contractor list, and the gate can refuse contractors who have not passed.",
    "benefits": [
      {
        "title": "No more induction queues",
        "text": "Workers finish the induction before they arrive, so the first morning starts with work, not paperwork."
      },
      {
        "title": "Understood, not just signed",
        "text": "A short quiz with your pass mark shows the induction was understood; wrong answers are shown so they read it again."
      },
      {
        "title": "Checked at the gate",
        "text": "Link the induction to a site gate and contractors without a valid induction are refused at sign-in."
      }
    ],
    "capabilities": [
      "Sections for emergency arrangements, PPE, site hazards and rules, plus an optional video link",
      "Quiz with up to 20 questions and your own pass mark",
      "Signature by typing the name again; reference number on the result screen",
      "Construction safety card check (White Card, CSCS, OSHA 10/30 card and others) with expiry date",
      "Validity period; the record expires early if the safety card expires first",
      "Machine translation into African and international languages on the phone, with a note to ask when something is unclear",
      "Passing updates the matching contractor worker record; results list with score, card and date"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining",
      "manufacturing"
    ],
    "related": [
      "visitor-sign-in-app",
      "contractor-management-software",
      "swms-software"
    ],
    "faqs": [
      {
        "q": "Do workers need an account?",
        "a": "No. They open the induction from the QR code or link on their own phone. Nothing is installed."
      },
      {
        "q": "Can the induction be in other languages?",
        "a": "Yes. Workers choose a language on the page and the content is machine translated. The English text stays the reference."
      },
      {
        "q": "What happens when the induction changes?",
        "a": "Changing the content creates a new version; records keep the version that was passed."
      }
    ],
    "keywords": [
      "site induction app",
      "online site induction",
      "construction site induction",
      "contractor induction software",
      "safety induction quiz",
      "digital induction QR code",
      "induction checklist",
      "site orientation app",
      "white card check",
      "CSCS card check"
    ]
  },
  {
    "slug": "visitor-sign-in-app",
    "name": "Site Sign-in & Visitor Management",
    "summary": "QR code sign-in at the gate for workers, contractors and visitors, a live list of who is on site and a pass on the phone.",
    "title": "Site Sign-in App & Visitor Management by QR Code | SafeTrack Pro",
    "description": "QR code site sign-in for contractors, visitors and staff: site rules accepted on the phone, a digital pass, sign-out and a live on-site list for roll call.",
    "h1": "Know who is on site right now, without a paper book",
    "lead": "Put a QR code at each gate. People sign in on their own phone, accept the site rules and get a pass. Supervisors see who is on site now, the roll call uses the same list and nobody is left behind in an emergency.",
    "benefits": [
      {
        "title": "Live headcount",
        "text": "The on-site list updates as people sign in and out, and feeds the emergency roll call."
      },
      {
        "title": "Rules accepted every time",
        "text": "Site rules are shown before sign-in and the acceptance is recorded."
      },
      {
        "title": "Contractor checks",
        "text": "Contractor names are matched to your approved firms and their induction status is shown to staff."
      }
    ],
    "capabilities": [
      "QR code per gate or site; no app to install",
      "Visitor, contractor and employee sign-in with host and purpose",
      "Digital pass on the phone; sign-out from the pass or by staff",
      "Flags people still signed in after 18 hours",
      "Live on-site list for supervisors and the Today board",
      "Feeds emergency roll call and shows first aiders on site",
      "Optional: refuse contractors without a valid site induction"
    ],
    "industries": [
      "construction",
      "manufacturing",
      "oil-and-gas",
      "mining",
      "chemical"
    ],
    "related": [
      "emergency-roll-call-app",
      "site-induction-software",
      "contractor-management-software"
    ],
    "faqs": [
      {
        "q": "Do visitors need to download an app?",
        "a": "No. The QR code opens a web page on any phone."
      },
      {
        "q": "What if someone forgets to sign out?",
        "a": "Staff can sign them out, and people still signed in after 18 hours are flagged so the list stays accurate."
      }
    ],
    "keywords": [
      "site sign in app",
      "visitor management system",
      "contractor sign in app",
      "QR code sign in",
      "construction site sign in",
      "digital visitor book",
      "who is on site",
      "gate sign in system",
      "visitor log app",
      "site attendance app"
    ]
  },
  {
    "slug": "contractor-management-software",
    "name": "Contractor Management",
    "summary": "Approve contractor firms, keep their workers, inductions and documents in date, and score each firm on safety.",
    "title": "Contractor Management Software & Safety Scorecard | SafeTrack Pro",
    "description": "Contractor management: pre-qualification and insurance before approval, worker lists with induction validity, and a safety scorecard per firm from real site records.",
    "h1": "Contractors approved, inducted and scored on what really happens on site",
    "lead": "Approve a firm only when its pre-qualification answers and insurance are in order. Keep its workers and their inductions in date, and see a safety score built from inductions, documents, sign-out discipline and the events recorded against the firm.",
    "benefits": [
      {
        "title": "Approve with evidence",
        "text": "A firm drops back to pending when an answer or the insurance stops being valid."
      },
      {
        "title": "Workers in date",
        "text": "Induction validity per worker, shown at the gate and on the Today board."
      },
      {
        "title": "Score that means something",
        "text": "The subcontractor scorecard weighs inductions, documents, sign-out, approval and safety events."
      }
    ],
    "capabilities": [
      "Contractor firms with trade, contacts, pre-qualification answers and insurance expiry",
      "Approval only when every pre-qualification answer is yes and insurance is valid",
      "Contractor workers with induction date and expiry",
      "Subcontractor scorecard: inductions 30, documents 20, sign-out 10, approval 10, events 30",
      "Site induction and SWMS sign-on on the worker's phone",
      "Site sign-in matched to approved firms"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining",
      "manufacturing",
      "chemical"
    ],
    "related": [
      "site-induction-software",
      "visitor-sign-in-app",
      "swms-software"
    ],
    "faqs": [
      {
        "q": "How is the contractor score worked out?",
        "a": "From five parts: inductions (30), documents (20), signing out (10), approval status (10) and the safety events recorded against the firm (30)."
      },
      {
        "q": "Can contractors see their own score?",
        "a": "The score is for your team. Share it in your contractor reviews."
      }
    ],
    "keywords": [
      "contractor management software",
      "subcontractor management",
      "contractor prequalification",
      "contractor safety management",
      "contractor compliance tracking",
      "subcontractor scorecard",
      "contractor insurance tracking",
      "contractor onboarding"
    ]
  },
  {
    "slug": "swms-software",
    "name": "SWMS & Method Statements",
    "summary": "Safe work method statements with steps, hazards and controls, approved by a supervisor and signed by the crew on their phones.",
    "title": "SWMS Software: Method Statements Signed by the Crew | SafeTrack Pro",
    "description": "SWMS and method statement software: the 18 high-risk construction work activities, steps with hazards and controls, approval, versions and crew sign-on by QR code.",
    "h1": "Method statements the crew has actually read and signed",
    "lead": "Write the SWMS step by step with its hazards and controls, tick the high-risk construction work it covers and send it for approval. The crew read it on their phones in their own language and sign. Change it, and it needs approving and signing again.",
    "benefits": [
      {
        "title": "Every high-risk activity covered",
        "text": "Tick the high-risk construction work activities from the model WHS Regulations, such as falls over 2 m, trenches over 1.5 m or tilt-up panels."
      },
      {
        "title": "Signed by the people doing the work",
        "text": "Crew members sign on their phone; the list shows who signed which version."
      },
      {
        "title": "Daily pre-task plans",
        "text": "Before work, the crew lead records today's hazards and controls and who was briefed."
      }
    ],
    "capabilities": [
      "18 high-risk construction work activities (model WHS Regulations r. 291) to tick",
      "Steps with hazards, controls and who is responsible; PPE, plant and permits",
      "Approval by another supervisor when one exists; review date",
      "Editing an approved SWMS makes a new version that must be approved and signed again",
      "Crew sign-on by QR code without an account, with machine translation",
      "Daily pre-task plans linked to the SWMS, with the crew briefed",
      "SWMS past their review date shown on the Today board"
    ],
    "industries": [
      "construction",
      "mining",
      "oil-and-gas",
      "manufacturing"
    ],
    "related": [
      "site-induction-software",
      "permit-to-work-software",
      "ai-risk-assessment-software"
    ],
    "faqs": [
      {
        "q": "Is a SWMS the same as a method statement or JSA?",
        "a": "They cover the same idea: the steps of the job, the hazards and the controls. Australia calls it a SWMS for high-risk construction work; elsewhere it is often a method statement, JSA or JHA."
      },
      {
        "q": "What happens to signatures when the SWMS changes?",
        "a": "They stay with the old version. The new version needs approval and new signatures."
      }
    ],
    "keywords": [
      "SWMS software",
      "safe work method statement",
      "method statement software",
      "JSA app",
      "job safety analysis software",
      "JHA app",
      "pre task plan app",
      "high risk construction work SWMS",
      "SWMS template",
      "method statement template"
    ]
  },
  {
    "slug": "training-matrix-software",
    "name": "Competence & Training Matrix",
    "summary": "Who is trained and competent for what, with expiry dates, reminders, and checks when someone starts high-risk work.",
    "title": "Training Matrix & Competence Management Software | SafeTrack Pro",
    "description": "Training matrix and competence software: certificates and competences per person with expiry dates, reminders before they expire, and checks for high-risk work.",
    "h1": "A training matrix that warns you before a ticket runs out",
    "lead": "Keep each person's training and competence records, including contractor workers, with their expiry dates. See the gaps in the matrix, get reminders before certificates expire and see when someone starts high-risk work without the competence it needs.",
    "benefits": [
      {
        "title": "The whole matrix on one page",
        "text": "People down the side, competences across the top, coloured by in date, expiring or missing."
      },
      {
        "title": "Reminders before expiry",
        "text": "Alerts go out before certificates run out so renewals are booked in time."
      },
      {
        "title": "Checked at the task",
        "text": "High-risk Ready Check tasks show when the person does not hold an in-date competence."
      }
    ],
    "capabilities": [
      "Competences per employee and contractor worker with issue and expiry dates",
      "Matrix view with in date, expiring soon and missing",
      "Reminders before certificates expire",
      "First aiders, respirator fit tests and other roles taken from the matrix by other modules",
      "High-risk tasks checked against the matrix on the Today board"
    ],
    "industries": [
      "construction",
      "manufacturing",
      "oil-and-gas",
      "mining",
      "healthcare"
    ],
    "related": [
      "workforce-management-software",
      "contractor-management-software",
      "ready-check-software"
    ],
    "faqs": [
      {
        "q": "Does it include contractors?",
        "a": "Yes. Contractor workers can hold competences just like employees."
      },
      {
        "q": "Can other modules use the matrix?",
        "a": "Yes. For example first aid cover uses in-date first aiders, and silica records check the respirator fit test."
      }
    ],
    "keywords": [
      "training matrix software",
      "competency management system",
      "training records software",
      "certificate expiry tracking",
      "skills matrix",
      "competence matrix",
      "training tracker",
      "ticket expiry reminders"
    ]
  },
  {
    "slug": "emergency-roll-call-app",
    "name": "Emergency Roll Call",
    "summary": "In an evacuation, everyone signed in on site is listed on a phone so wardens can mark who is safe and see who is missing.",
    "title": "Emergency Roll Call & Mustering App | SafeTrack Pro",
    "description": "Emergency roll call app: start from the live site sign-in list, mark people safe at the muster point on a phone and see at once who is still missing.",
    "h1": "Know in minutes who is safe and who is missing",
    "lead": "When the alarm goes, start a roll call. Everyone signed in on site is listed on the wardens' phones. Mark people safe as they arrive at the muster point; the people still missing stay at the top.",
    "benefits": [
      {
        "title": "From the real headcount",
        "text": "The list comes from site sign-in, including visitors and contractors, not from a paper book."
      },
      {
        "title": "Missing people first",
        "text": "Anyone not yet accounted for stays at the top so the search starts sooner."
      },
      {
        "title": "A record afterwards",
        "text": "The roll call keeps who was marked safe and when, for the drill or incident report."
      }
    ],
    "capabilities": [
      "Roll call started from the live on-site list",
      "Wardens mark people safe on a phone",
      "Missing list always visible",
      "Includes visitors and contractors signed in at the gate",
      "Record kept for drills and incidents"
    ],
    "industries": [
      "construction",
      "manufacturing",
      "oil-and-gas",
      "mining",
      "chemical"
    ],
    "related": [
      "visitor-sign-in-app",
      "first-aid-management-software",
      "workforce-management-software"
    ],
    "faqs": [
      {
        "q": "Where does the list come from?",
        "a": "From site sign-in, so it is only as good as signing in and out. People still signed in after 18 hours are flagged before an emergency."
      }
    ],
    "keywords": [
      "emergency roll call app",
      "mustering app",
      "evacuation roll call",
      "muster point app",
      "fire roll call",
      "emergency headcount app",
      "evacuation management software"
    ]
  },
  {
    "slug": "osha-300-log-software",
    "name": "Injury Cases & OSHA 300 Log",
    "summary": "Injury cases from the first report to return to work, with the recordability check and an OSHA-style log.",
    "title": "Injury Case Management & OSHA 300 Log Software | SafeTrack Pro",
    "description": "Injury case management and OSHA 300 log: cases from incident reports, recordability checks against the OSHA first aid list, and injury rates such as TRIR and LTIFR.",
    "h1": "Injury cases and the OSHA log, kept in step with your incidents",
    "lead": "Each injury becomes a case linked to its incident. The recordability check uses the OSHA first aid list, the log is built from the cases and the injury rates in analytics use the same records.",
    "benefits": [
      {
        "title": "One record, many uses",
        "text": "The incident, the case, the log and the KPI dashboard use the same data."
      },
      {
        "title": "Recordable or not",
        "text": "Treatments beyond the OSHA first aid list are flagged as possibly recordable."
      },
      {
        "title": "Rates you can trust",
        "text": "TRIR comes from classified injury outcomes, not from a manual count."
      }
    ],
    "capabilities": [
      "Injury cases linked to incidents",
      "Recordability check against OSHA 29 CFR 1904.7(b)(5)(ii) first aid list",
      "OSHA-style injury and illness log from the cases",
      "TRIR and LTIFR in the analytics dashboard",
      "First aid log prompts \"raise incident\" when a case goes beyond first aid"
    ],
    "industries": [
      "construction",
      "manufacturing",
      "healthcare",
      "oil-and-gas",
      "mining"
    ],
    "related": [
      "incident-reporting-software",
      "sif-prevention-software",
      "hse-analytics-software"
    ],
    "faqs": [
      {
        "q": "Does it file with OSHA for me?",
        "a": "No. It keeps your records and the log; you submit to OSHA yourself where required."
      }
    ],
    "keywords": [
      "OSHA 300 log software",
      "injury case management",
      "OSHA recordable",
      "injury tracking software",
      "OSHA 300 log template",
      "workplace injury log",
      "TRIR calculator",
      "lost time injury tracking"
    ],
    "note": "Check recordability decisions against the OSHA rules or your local reporting law."
  },
  {
    "slug": "sif-prevention-software",
    "name": "SIF Prevention",
    "summary": "Find the events that could have killed or seriously injured someone, even when nobody was hurt, and fix them first.",
    "title": "SIF Prevention Software: Fatality Potential Reviews | SafeTrack Pro",
    "description": "SIF prevention software: review incidents and near misses for serious injury and fatality potential, with energy-based classes and a CAPA for each.",
    "h1": "Spot the near misses that could have been fatal",
    "lead": "Most serious injuries come from a small group of high-energy events. Review each incident and near miss for serious injury and fatality (SIF) potential, and every potential SIF event gets its own corrective action.",
    "benefits": [
      {
        "title": "Potential, not just outcome",
        "text": "A dropped load that missed someone is treated as the serious event it was."
      },
      {
        "title": "Energy-based classes",
        "text": "High-energy sources such as gravity, motion and electricity guide the review."
      },
      {
        "title": "Fixed, not filed",
        "text": "Each potential SIF event needs a CAPA, tracked to closure."
      }
    ],
    "capabilities": [
      "SIF potential review for incidents and near misses",
      "Energy-based potential SIF classes",
      "A corrective action (CAPA) per SIF event",
      "Injury case lock so the review cannot be quietly downgraded",
      "SIF trends in analytics"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining",
      "manufacturing"
    ],
    "related": [
      "incident-reporting-software",
      "capa-software",
      "osha-300-log-software"
    ],
    "faqs": [
      {
        "q": "What is a SIF?",
        "a": "A serious injury or fatality. SIF potential means the event could have caused one, whatever actually happened."
      }
    ],
    "keywords": [
      "SIF prevention",
      "serious injury and fatality",
      "SIF potential",
      "high energy hazards",
      "near miss SIF",
      "fatality prevention software",
      "SIF exposure"
    ]
  },
  {
    "slug": "heat-stress-management-software",
    "name": "Heat Stress Management",
    "summary": "Hourly work, rest and water plan from WBGT, Gulf midday bans, new-worker acclimatisation and welfare checks.",
    "title": "Heat Stress Management Software: WBGT Work/Rest Plan | SafeTrack Pro",
    "description": "Heat stress software: WBGT from the forecast or a meter, hourly work/rest and water plan, Gulf midday ban hours, acclimatisation and welfare checks.",
    "h1": "A heat stress plan for every hour of the shift",
    "lead": "See the WBGT for each hour of the day, from the forecast or from a meter reading on site. See the work and rest cycle it means for light, moderate and heavy work. Midday bans, new-worker acclimatisation and water and shade checks are built in.",
    "benefits": [
      {
        "title": "Hour by hour",
        "text": "Normal work, 45/15, 30/30, 15/45 or stop, shown for each hour of the shift."
      },
      {
        "title": "Gulf rules built in",
        "text": "Midday outdoor work bans for Qatar, the UAE, Saudi Arabia, Kuwait and Oman, and the Qatar WBGT 32.1 C stop value."
      },
      {
        "title": "New workers protected",
        "text": "New and returning workers follow a reduced schedule, building up day by day."
      }
    ],
    "capabilities": [
      "WBGT from the forecast (shade estimate plus an allowance for direct sun) or from a WBGT meter reading",
      "Work/rest regimen per workload, with limits your company can change",
      "Midday bans by country and the Qatar 32.1 C WBGT stop",
      "Acclimatisation: 20, 40, 60, 80, 100 % for new workers; 50, 60, 80, 100 % for returning workers",
      "Water guidance and daily welfare check (water, shade, cooling, buddy system, first aid)",
      "Alerts and Today board entries when work must stop"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining",
      "manufacturing"
    ],
    "related": [
      "weather-safety-alerts",
      "construction-site-diary-software",
      "ready-check-software"
    ],
    "faqs": [
      {
        "q": "Is the forecast WBGT accurate?",
        "a": "It is an estimate. Near a limit, measure WBGT on site with a meter and record the reading; the plan uses it straight away."
      },
      {
        "q": "Which limits are used?",
        "a": "Screening values for acclimatised workers as printed in the OSHA Technical Manual, which your company can edit. Check the current ACGIH TLV and your local law."
      }
    ],
    "keywords": [
      "heat stress management",
      "WBGT work rest schedule",
      "heat illness prevention plan",
      "heat stress app",
      "WBGT calculator",
      "Qatar midday ban",
      "summer working hours ban",
      "acclimatization schedule",
      "heat stress monitoring construction",
      "work rest cycle heat"
    ],
    "note": "Heat illness can kill. Use measured WBGT near the limits and follow your local law."
  },
  {
    "slug": "psychosocial-risk-software",
    "name": "Workplace Mental Health & Psychosocial Risk",
    "summary": "Anonymous wellbeing check-ins, peer supporters on site, crisis lines and psychosocial risk assessments.",
    "title": "Workplace Mental Health & Psychosocial Risk Software | SafeTrack Pro",
    "description": "Workplace mental health tools: anonymous check-ins, results only for groups of five or more, peer supporters, requests to talk and psychosocial risk.",
    "h1": "Look after minds on site, not just bodies",
    "lead": "Workers check in anonymously in a few taps. Results are shown only for groups of five or more, and people can ask to be contacted. Named peer supporters are listed for each site. The psychosocial risk assessment covers 14 common hazards.",
    "benefits": [
      {
        "title": "Anonymous by design",
        "text": "No name is stored unless the person asks to be contacted."
      },
      {
        "title": "Help is one tap away",
        "text": "Peer supporters and a free crisis line are shown on every check-in."
      },
      {
        "title": "Managed like any other risk",
        "text": "Rate job demands, support, bullying, remote work and more, with controls and review dates."
      }
    ],
    "capabilities": [
      "Daily anonymous check-in with mood and optional concerns",
      "Weekly results only for groups of 5 or more",
      "Request to talk alerts supervisors",
      "Peer supporters per site with languages and phone",
      "Crisis line for the company country, or a link to free helplines worldwide",
      "Psychosocial risk assessment covering 14 common hazards with controls"
    ],
    "industries": [
      "construction",
      "mining",
      "oil-and-gas",
      "manufacturing",
      "healthcare"
    ],
    "related": [
      "anonymous-safety-reporting",
      "fatigue-management-software",
      "toolbox-talk-generator"
    ],
    "faqs": [
      {
        "q": "Can managers see who answered?",
        "a": "No. Check-ins are not linked to a person, and results for small groups are hidden."
      }
    ],
    "keywords": [
      "workplace mental health app",
      "psychosocial risk assessment",
      "construction mental health",
      "wellbeing check in app",
      "suicide prevention construction",
      "psychosocial hazards",
      "peer support program",
      "mental health toolbox talk"
    ],
    "note": "Not a medical or crisis service. In danger, call your local emergency number."
  },
  {
    "slug": "hot-work-permit-software",
    "name": "Hot Work Permit & Fire Watch",
    "summary": "Hot work permits, a fire watch countdown after the work ends and the final checks before the watch is closed.",
    "title": "Hot Work Permit & Fire Watch App | SafeTrack Pro",
    "description": "Hot work permit and fire watch app: a timed fire watch when welding or cutting ends, 60 minutes minimum, final checks and a fire alarm from the phone.",
    "h1": "The fire watch does not end until the checks are done",
    "lead": "When welding, cutting or grinding ends, the fire watcher starts a timed watch. It cannot be closed early, closing needs the final checks and a fire or smoke alarm alerts supervisors at once.",
    "benefits": [
      {
        "title": "A timer everyone can see",
        "text": "Running watches show the minutes left; overdue sign-offs turn red on the Today board."
      },
      {
        "title": "No early finish",
        "text": "At least 60 minutes after hot work ends (NFPA 51B, 2019 edition), longer if your company sets it."
      },
      {
        "title": "Hot work kept apart",
        "text": "Trade clash checks flag hot work next to combustibles or confined space entry."
      }
    ],
    "capabilities": [
      "Hot work permits in the permit to work module",
      "Fire watch linked to the permit, with watcher and location",
      "Company minimum fire watch time (default 60 minutes)",
      "Final checks: no smoke or glowing, surfaces cooled, extinguisher at hand, debris cleared",
      "Fire or smoke alarm from the phone alerts supervisors",
      "Trade clash warnings for hot work near combustibles"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "manufacturing",
      "maritime",
      "chemical"
    ],
    "related": [
      "permit-to-work-software",
      "trade-clash-lookahead-software",
      "site-check-software"
    ],
    "faqs": [
      {
        "q": "How long is the fire watch?",
        "a": "At least 60 minutes after hot work ends under NFPA 51B (2019 edition). Your company can require longer, and local fire rules may differ."
      }
    ],
    "keywords": [
      "hot work permit app",
      "fire watch log",
      "fire watch app",
      "hot work permit software",
      "welding permit",
      "NFPA 51B fire watch",
      "hot work checklist"
    ]
  },
  {
    "slug": "test-and-tag-software",
    "name": "Test & Tag / Temporary Electrical",
    "summary": "Portable tools, leads, RCD/GFCI devices and site boards tested on time, with red tags for anything overdue or failed.",
    "title": "Test and Tag Software: RCD, GFCI & Tool Testing | SafeTrack Pro",
    "description": "Test and tag software for construction: tools, leads, RCD/GFCI and boards with US or UK test intervals, RCD trip times, quarterly colours and do-not-use alerts.",
    "h1": "Every tool, lead and RCD tested on time",
    "lead": "Register portable tools, extension leads, RCD/GFCI devices, distribution boards, generators and lighting. Each item shows its next checks; anything failed or overdue is marked do not use and appears on the Today board.",
    "benefits": [
      {
        "title": "US or UK rules",
        "text": "OSHA 1926.404 assured equipment grounding intervals or HSE INDG236 / IET Guidance Note 3 intervals."
      },
      {
        "title": "RCD trip times",
        "text": "Enter the measured trip time; more than 300 ms is a fail."
      },
      {
        "title": "Tags you can trust",
        "text": "The quarterly colour is recorded with each passed test."
      }
    ],
    "capabilities": [
      "Tools, leads, RCD/GFCI, boards, generators, transformers and lighting",
      "Daily or weekly user checks, formal visual inspections and combined inspection and test",
      "RCD trip time test with a 300 ms limit",
      "Competent person named on every formal test",
      "Quarterly colour code (your own colours if you prefer)",
      "Failed or overdue items marked do not use, with alerts",
      "Boards and RCDs pinned on the live site plan"
    ],
    "industries": [
      "construction",
      "manufacturing",
      "mining",
      "oil-and-gas"
    ],
    "related": [
      "scaffold-inspection-software",
      "site-logistics-plan-software",
      "safety-inspection-software"
    ],
    "faqs": [
      {
        "q": "Is the colour code a legal requirement?",
        "a": "No. OSHA asks for a record of the tests; the colour is a common way to show a tool was tested this quarter."
      }
    ],
    "keywords": [
      "test and tag software",
      "PAT testing app",
      "GFCI testing log",
      "RCD testing",
      "assured equipment grounding program",
      "electrical tool inspection",
      "extension cord inspection",
      "construction electrical safety"
    ]
  },
  {
    "slug": "scaffold-inspection-software",
    "name": "Scaffold Inspection & Tags",
    "summary": "Scaffold tags that turn red when an inspection is missed, with checks before each shift and a register for every scaffold.",
    "title": "Scaffold Inspection App & Scaffold Tag System | SafeTrack Pro",
    "description": "Scaffold inspection app: each scaffold with its tag status, checks before every shift or by days, failed checks marked do not use, pins on the site plan.",
    "h1": "Scaffold tags that know when the last inspection was",
    "lead": "Every scaffold is in the equipment register with a red, amber or green tag. The tag turns amber when the shift inspection is due. It turns red when a check fails or the inspection is overdue. So nobody climbs a scaffold that has not been checked.",
    "benefits": [
      {
        "title": "Before each shift",
        "text": "Use the OSHA 1926.451(f)(3) rule of an inspection before each shift, or your own interval in days."
      },
      {
        "title": "Red means stop",
        "text": "A failed inspection marks the scaffold do not use straight away."
      },
      {
        "title": "Seen on the plan",
        "text": "Pin scaffolds on the site drawing and the pin takes the tag colour."
      }
    ],
    "capabilities": [
      "Scaffold register from the equipment register with QR tags",
      "Inspection rule: each shift (default 12 hours) or every N days",
      "Red, amber and green tag status with the reason",
      "Inspections on a phone from the equipment register",
      "Live site plan pins with the tag colour"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "manufacturing"
    ],
    "related": [
      "safety-inspection-software",
      "scan-before-use-equipment-verification",
      "site-logistics-plan-software"
    ],
    "faqs": [
      {
        "q": "Can workers scan the scaffold tag?",
        "a": "Yes. The QR tag from the equipment register shows the status; public scanning is a company setting, off by default."
      }
    ],
    "keywords": [
      "scaffold inspection app",
      "scaffold tag system",
      "scaffold inspection checklist",
      "scaffold register",
      "scafftag",
      "scaffold inspection software",
      "OSHA scaffold inspection"
    ]
  },
  {
    "slug": "excavation-safety-software",
    "name": "Excavation & Trench Safety",
    "summary": "Excavations closed until a competent person checks them, protection rules by depth and a permit to dig for buried services.",
    "title": "Excavation & Trench Safety Software | SafeTrack Pro",
    "description": "Excavation safety software: daily competent person checks, protection from 1.5 m (5 ft), engineer design over 6.1 m and a permit to dig for services.",
    "h1": "No entry until today's check is done",
    "lead": "Each excavation shows entry OK or no entry. Entry stays closed until today's competent-person check passes, and design problems such as missing protection or a missing engineer's design are listed. A permit to dig covers buried services and overhead lines.",
    "benefits": [
      {
        "title": "Daily check",
        "text": "No check today means no entry (OSHA 1926.651(k))."
      },
      {
        "title": "Rules by depth",
        "text": "Protection from 1.5 m / 5 ft unless in stable rock; engineer design or tabulated data over 6.1 m / 20 ft."
      },
      {
        "title": "Services and power lines",
        "text": "Permit to dig with drawings, cable locator scan, hand-dig zone and overhead line clearance by voltage."
      }
    ],
    "capabilities": [
      "Excavation register with depth, soil type, protection and egress",
      "Daily competent-person checklist; failed check closes entry",
      "Hazard events after the last check reopen the check",
      "Air test before entry where a hazardous atmosphere could exist",
      "Permit to dig with OSHA 1926.1408 Table A clearances for overhead lines",
      "Plant near excavations flagged in the trade clash lookahead"
    ],
    "industries": [
      "construction",
      "mining",
      "oil-and-gas"
    ],
    "related": [
      "permit-to-work-software",
      "trade-clash-lookahead-software",
      "site-logistics-plan-software"
    ],
    "faqs": [
      {
        "q": "Which rules are used?",
        "a": "OSHA 29 CFR 1926 Subpart P for excavations and 1926.1408 Table A for overhead line distances. Local rules may be stricter."
      }
    ],
    "keywords": [
      "excavation safety",
      "trench safety app",
      "excavation inspection checklist",
      "permit to dig",
      "trench shoring requirements",
      "competent person excavation inspection",
      "excavation permit",
      "ground disturbance permit"
    ]
  },
  {
    "slug": "temporary-works-software",
    "name": "Temporary Works",
    "summary": "Temporary works register with design checks by category, permit to load and permit to strike.",
    "title": "Temporary Works Register & Permit to Load Software | SafeTrack Pro",
    "description": "Temporary works software: BS 5975 categories, independent design checks, permit to load, and permit to strike only when strength and age are reached.",
    "h1": "Temporary works checked, loaded and struck in the right order",
    "lead": "Register each temporary work, check the design by its category and issue the permit to load. Strike only when the concrete has reached its strength and age, or the designer has approved it in writing.",
    "benefits": [
      {
        "title": "Independent checks",
        "text": "Category 2 checkers are not the designer; category 3 checkers come from another organisation."
      },
      {
        "title": "Permit to load",
        "text": "The person who put it up cannot issue its permit to load."
      },
      {
        "title": "Safe striking",
        "text": "Strike needs the required strength and minimum age, or the designer's written approval."
      }
    ],
    "capabilities": [
      "Temporary works register with BS 5975 categories",
      "Design and check records with independence rules",
      "Permit to load and permit to strike",
      "Concrete test results recorded by anyone on site",
      "Changes and removals recorded"
    ],
    "industries": [
      "construction"
    ],
    "related": [
      "construction-site-diary-software",
      "permit-to-work-software",
      "design-risk-register-software"
    ],
    "faqs": [
      {
        "q": "Which standard is followed?",
        "a": "BS 5975 for the procedure. Your temporary works coordinator stays responsible."
      }
    ],
    "keywords": [
      "temporary works register",
      "permit to load",
      "permit to strike",
      "temporary works software",
      "BS 5975",
      "falsework",
      "formwork striking",
      "temporary works coordinator"
    ]
  },
  {
    "slug": "asbestos-register-software",
    "name": "Demolition & Asbestos Register",
    "summary": "Demolition cannot start until surveys, asbestos removal with clearance, service isolations and the exclusion zone are recorded.",
    "title": "Asbestos Register & Demolition Safety Software | SafeTrack Pro",
    "description": "Demolition and asbestos register: engineering survey, asbestos items through to clearance, services isolated and an exclusion zone before work starts.",
    "h1": "Demolition that cannot start until it is safe to start",
    "lead": "Each demolition or refurbishment job has a start gate. It lists everything still open, such as the engineering survey, asbestos not yet cleared, a live gas supply or a missing exclusion zone. The job cannot start until the list is empty.",
    "benefits": [
      {
        "title": "Asbestos tracked to clearance",
        "text": "Each item moves from suspected to confirmed, removed and cleared, with the contractor and certificate."
      },
      {
        "title": "Services proved",
        "text": "Electricity, gas, water, sewer and telecom recorded as isolated or not present, with who and when."
      },
      {
        "title": "A gate, not a checklist",
        "text": "Starting is refused while anything is open."
      }
    ],
    "capabilities": [
      "Engineering survey before demolition (OSHA 1926.850(a))",
      "Asbestos survey and register: suspected, confirmed, removed, cleared",
      "Clearance certificate and removal contractor required to clear an item",
      "Service isolations recorded (1926.850(c))",
      "Method statement reference and exclusion zone",
      "Explosive demolition needs a named licensed specialist"
    ],
    "industries": [
      "construction",
      "manufacturing",
      "chemical"
    ],
    "related": [
      "construction-legal-checklist",
      "permit-to-work-software",
      "site-logistics-plan-software"
    ],
    "faqs": [
      {
        "q": "Does it replace an asbestos survey?",
        "a": "No. It records the survey and tracks each item; the survey must be done by a competent surveyor."
      }
    ],
    "keywords": [
      "asbestos register software",
      "demolition safety",
      "asbestos management plan",
      "pre demolition survey",
      "asbestos clearance certificate",
      "demolition checklist",
      "refurbishment asbestos survey"
    ]
  },
  {
    "slug": "site-logistics-plan-software",
    "name": "Live Site Plan",
    "summary": "Upload the site drawing and pin openings, excavations, scaffolds, permits and muster points that show their live status.",
    "title": "Live Site Logistics Plan with Status Pins | SafeTrack Pro",
    "description": "Live site plan software: upload a drawing or PDF and pin openings, excavations, scaffolds, permits and muster points that change colour with their status.",
    "h1": "A site plan that turns red where the problems are",
    "lead": "Upload the site or floor drawing as an image or PDF and pin the things that matter. Each pin takes the live status of its record, so a failed scaffold check or an unprotected opening turns red on the plan straight away.",
    "benefits": [
      {
        "title": "Live, not a snapshot",
        "text": "Pins read the status of the opening, excavation, scaffold, permit or electrical board they point to."
      },
      {
        "title": "Fixed points too",
        "text": "First aid, AEDs, muster points, fire points, welfare, storage and exclusion zones."
      },
      {
        "title": "Morning briefing ready",
        "text": "A list of red and amber pins sits next to the plan."
      }
    ],
    "capabilities": [
      "Upload JPEG, PNG or PDF (page 1); up to 50 plans",
      "Pins linked to openings, excavations, scaffolds, permits, permits to dig, electrical boards, demolition jobs, temporary works and dropped-object findings",
      "Fixed points: first aid, muster point, fire point, welfare, crane zone, exclusion zone, traffic route, storage",
      "Zone circles for exclusion and crane areas",
      "Needs-attention list"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "manufacturing",
      "mining"
    ],
    "related": [
      "excavation-safety-software",
      "scaffold-inspection-software",
      "trade-clash-lookahead-software"
    ],
    "faqs": [
      {
        "q": "Can workers see the plan?",
        "a": "Yes, everyone in the company can view it; only supervisors can add pins."
      }
    ],
    "keywords": [
      "site logistics plan",
      "construction site plan app",
      "site layout plan",
      "hazard map",
      "site map software",
      "construction site logistics"
    ]
  },
  {
    "slug": "worker-accommodation-inspection-software",
    "name": "Worker Accommodation & Welfare Inspections",
    "summary": "Labour camp inspections with room occupancy limits, and daily welfare checks on site.",
    "title": "Worker Accommodation & Labour Camp Inspection App | SafeTrack Pro",
    "description": "Worker accommodation inspections: room occupancy and floor area against your limits, cooling, water, toilets, fire safety, complaints, and daily site welfare checks.",
    "h1": "Decent housing and welfare for every worker, checked",
    "lead": "Inspect each camp or housing block with a checklist and room-by-room occupancy. Overcrowded rooms and missing basics are listed with actions, supervisors are alerted and site welfare is checked every day.",
    "benefits": [
      {
        "title": "Room limits checked",
        "text": "Workers per room and floor area per worker against your limits."
      },
      {
        "title": "The basics covered",
        "text": "Cooling, beds, water, toilets, kitchen, fire safety, electrics, pests, laundry, storage and a way to complain."
      },
      {
        "title": "Site welfare too",
        "text": "Toilets, washing, drinking water, rest areas, changing and first aid."
      }
    ],
    "capabilities": [
      "Camp register with location, operator and capacity",
      "Inspection checklist with 11 items",
      "Rooms with workers and floor area; problems listed automatically",
      "Default limits from Qatar Law No. 17 of 2005 (4 m2 per worker, 4 per room), editable for stricter client standards",
      "Actions required when anything fails; supervisors alerted",
      "Daily site welfare check"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining"
    ],
    "related": [
      "heat-stress-management-software",
      "psychosocial-risk-software",
      "contractor-management-software"
    ],
    "faqs": [
      {
        "q": "Which limits are used?",
        "a": "By default the Qatar permanent housing limits; set your own if your client or country requires more space."
      }
    ],
    "keywords": [
      "labour camp inspection",
      "worker accommodation standards",
      "worker welfare inspection",
      "camp inspection checklist",
      "migrant worker welfare",
      "site welfare facilities"
    ]
  },
  {
    "slug": "trade-clash-lookahead-software",
    "name": "Trade Clash & Lookahead",
    "summary": "A two-week lookahead that flags trades working above each other, lifts over people and hot work near combustibles.",
    "title": "Trade Clash Detection & 2-Week Lookahead | SafeTrack Pro",
    "description": "Construction lookahead with trade clash checks: work overhead, lifts over people, hot work near combustibles and plant near trenches, by area and date.",
    "h1": "See the clash before two trades meet",
    "lead": "Each trade adds its work by area, level, dates and hazards. Overlapping work in the same area is checked straight away, stops and warnings are listed, and a supervisor records the agreed control.",
    "benefits": [
      {
        "title": "Stops first",
        "text": "Work above others, lifts over people, and hot work next to combustibles or confined space entry are stops."
      },
      {
        "title": "Warnings too",
        "text": "Plant near excavations or people, dust and noise reaching other trades, live electrical work."
      },
      {
        "title": "Agreed and recorded",
        "text": "Each clash keeps the control agreed, such as a protection deck or resequencing."
      }
    ],
    "capabilities": [
      "Activities with trade, area, level, dates, hazards and headcount",
      "Lookahead of 7 to 42 days in a grid",
      "Clash rules for 10 hazard types",
      "Agreed controls recorded by supervisors",
      "Unagreed stops for today and tomorrow on the Today board"
    ],
    "industries": [
      "construction",
      "oil-and-gas"
    ],
    "related": [
      "simops-management-software",
      "hot-work-permit-software",
      "lift-planning-software"
    ],
    "faqs": [
      {
        "q": "Is this the same as SIMOPS?",
        "a": "It is the construction version: simultaneous trades in the same area, checked day by day."
      }
    ],
    "keywords": [
      "construction lookahead",
      "trade coordination",
      "trade clash",
      "SIMOPS construction",
      "work area coordination",
      "overhead work exclusion zone",
      "look ahead schedule safety"
    ]
  },
  {
    "slug": "construction-legal-checklist",
    "name": "Construction Legal Checklist by Country",
    "summary": "The main legal documents a construction project needs in the UK, Australia, South Africa, Singapore, Brazil, India, Qatar and the US.",
    "title": "Construction Legal Checklist by Country (CDM, WHS) | SafeTrack Pro",
    "description": "Construction legal checklist by country: CDM 2015 F10 and construction phase plan, Australian WHS plan and SWMS, South African permit, Singapore DfS, NR-18 and more.",
    "h1": "Know which legal documents your project needs",
    "lead": "Enter the project facts, such as duration, workers, value and high-risk work, and choose the country. The checklist shows what applies, who is responsible and the law it comes from, and tracks each document to done with its reference.",
    "benefits": [
      {
        "title": "Thresholds worked out",
        "text": "For example the UK F10 notification, the Australian WHS plan at $250,000 or the South African construction work permit."
      },
      {
        "title": "Who does what",
        "text": "Each item names the duty holder: client, designer, principal contractor or employer."
      },
      {
        "title": "Proof kept",
        "text": "Done items need the document reference or where it is kept."
      }
    ],
    "capabilities": [
      "United Kingdom (CDM 2015)",
      "Australia (model WHS laws)",
      "South Africa (Construction Regulations 2014)",
      "Singapore (WSH Act, Design for Safety)",
      "Brazil (NR-18)",
      "India (BOCW Act)",
      "Qatar (heat stress, worker housing)",
      "United States (OSHA 29 CFR 1926)"
    ],
    "industries": [
      "construction"
    ],
    "related": [
      "design-risk-register-software",
      "compliance-management-software",
      "swms-software"
    ],
    "faqs": [
      {
        "q": "Is this legal advice?",
        "a": "No. It lists the main documents from the laws named. Laws change and local rules can add more; check with the regulator or an advisor."
      }
    ],
    "keywords": [
      "CDM 2015 checklist",
      "F10 notification",
      "construction phase plan",
      "WHS management plan",
      "construction work permit South Africa",
      "design for safety Singapore",
      "NR-18",
      "construction compliance checklist"
    ]
  },
  {
    "slug": "design-risk-register-software",
    "name": "Design Risk Register",
    "summary": "Designers record the risks they could not design out and what the contractor needs to know, ready for the health and safety file.",
    "title": "Design Risk Register for CDM & Design for Safety | SafeTrack Pro",
    "description": "Design risk register: hazards by element and phase, what the design did, residual risks, information for contractors and an export for the H&S file.",
    "h1": "Designers' risks passed on, not lost",
    "lead": "Record each significant risk by element and life-cycle phase, what the design did about it and what risk is left. A residual risk cannot be passed on without information for the contractor, and the register exports for the health and safety file.",
    "benefits": [
      {
        "title": "Every phase",
        "text": "Construction, use, maintenance and cleaning, and demolition."
      },
      {
        "title": "Nothing passed blind",
        "text": "Passing a residual risk needs the information the contractor needs."
      },
      {
        "title": "Ready for the file",
        "text": "Mark items for the health and safety file and export the register as CSV."
      }
    ],
    "capabilities": [
      "Register by element, discipline and phase",
      "Design action, eliminated flag and residual risk",
      "Information for contractors, users and maintainers",
      "Status: open, passed to the contractor, closed",
      "CSV export for the health and safety file"
    ],
    "industries": [
      "construction"
    ],
    "related": [
      "construction-legal-checklist",
      "temporary-works-software",
      "ai-risk-assessment-software"
    ],
    "faqs": [
      {
        "q": "Which laws ask for this?",
        "a": "UK CDM 2015 regulation 9 and Singapore's WSH (Design for Safety) Regulations, among others."
      }
    ],
    "keywords": [
      "design risk register",
      "designer risk assessment",
      "CDM designer duties",
      "design for safety",
      "DfS register",
      "residual risk register",
      "safety in design"
    ]
  },
  {
    "slug": "fatigue-management-software",
    "name": "Fatigue Management",
    "summary": "Long shifts, too many days in a row and short rest between shifts flagged from site sign-in times.",
    "title": "Fatigue Management Software from Shift Hours | SafeTrack Pro",
    "description": "Fatigue management from real sign-in times: long shifts, hours in seven days, days in a row and rest between shifts against your limits, shown on the Today board.",
    "h1": "Tired workers found before they get hurt",
    "lead": "Site sign-in already records when people arrive and leave. The fatigue view turns that into shift length, hours in the last seven days, days in a row and rest before each shift, and flags anyone over your limits.",
    "benefits": [
      {
        "title": "No extra data entry",
        "text": "Uses the sign-in and sign-out times you already have."
      },
      {
        "title": "Your limits",
        "text": "Longest shift, weekly hours, days in a row and minimum rest are company settings."
      },
      {
        "title": "On the Today board",
        "text": "Supervisors see who is over a limit before the shift starts."
      }
    ],
    "capabilities": [
      "Shifts from site sign-in (visits under 1 hour apart count as one shift)",
      "Longest shift, hours in 7 days, days in a row, rest between shifts",
      "Company limits; typical starting values 12 h, 60 h, 6 days, 10 h",
      "Forgotten sign-outs not counted as 24-hour shifts",
      "Today board entry for people over a limit"
    ],
    "industries": [
      "construction",
      "mining",
      "oil-and-gas",
      "manufacturing"
    ],
    "related": [
      "fit-for-shift-assessment",
      "visitor-sign-in-app",
      "psychosocial-risk-software"
    ],
    "faqs": [
      {
        "q": "Are the limits legal limits?",
        "a": "They are company settings with typical starting values. Local working time law may set other limits."
      }
    ],
    "keywords": [
      "fatigue management software",
      "shift fatigue",
      "working hours tracking",
      "fatigue risk management",
      "consecutive days worked",
      "rest between shifts",
      "fatigue app"
    ]
  },
  {
    "slug": "sds-management-software",
    "name": "SDS Management",
    "summary": "Safety data sheets in one register, read by QR code on any phone, in the worker's language, with GHS labels to print.",
    "title": "SDS Management Software with QR Codes | SafeTrack Pro",
    "description": "SDS management software: one register of safety data sheets with approval and review dates, a QR code per chemical for any phone, 41 languages, voice and GHS labels.",
    "h1": "Safety data sheets every worker can read, in their language",
    "lead": "Keep every safety data sheet in one register with approval and review dates. Each chemical gets a QR code: scan it on any phone, no login, and read the sheet in one of 41 languages or listen to it. Print GHS labels for secondary containers.",
    "benefits": [
      {
        "title": "A QR code on the shelf",
        "text": "Workers scan and read the current sheet; nothing to install, no account."
      },
      {
        "title": "In their language",
        "text": "African and international languages, with read-aloud for people who cannot read well."
      },
      {
        "title": "Labels in minutes",
        "text": "GHS labels with the UN pictograms and H and P statements, sized A4 down to small bottle labels."
      }
    ],
    "capabilities": [
      "SDS register with versions, approval and review dates",
      "QR code per chemical for public phone access, plus an offline text QR",
      "41 languages (machine translation) and read-aloud",
      "Fill chemical details from a free chemical database by name or CAS number",
      "GHS secondary container labels (A4, A5, A6, small) with the 9 UN pictograms",
      "Chemical register with storage compatibility and exposure records"
    ],
    "industries": [
      "chemical",
      "manufacturing",
      "healthcare",
      "construction",
      "oil-and-gas"
    ],
    "related": [
      "chemical-safety-software",
      "laboratory-safety-software",
      "compliance-management-software"
    ],
    "faqs": [
      {
        "q": "Do workers need an account to read an SDS?",
        "a": "No. The QR code opens the current sheet on any phone."
      },
      {
        "q": "Are translations official?",
        "a": "They are machine translations to help understanding. The supplier's sheet stays the reference."
      }
    ],
    "keywords": [
      "SDS management software",
      "safety data sheet app",
      "SDS binder online",
      "MSDS management",
      "SDS QR code",
      "GHS label maker",
      "chemical inventory software",
      "SDS in other languages",
      "HazCom compliance"
    ]
  },
  {
    "slug": "isolation-management-software",
    "name": "Isolation Management",
    "summary": "Isolations listed against the permit, verified by a second person, before the work can start.",
    "title": "Isolation Management Software for Permits to Work | SafeTrack Pro",
    "description": "Isolation management: isolation points on the permit, independent second-person verification, permit start blocked until verified, removal tracked.",
    "h1": "No permit starts on an unverified isolation",
    "lead": "List each isolation point for the job, have it verified by a second person and keep the permit from starting until every isolation is verified. Removal of isolations is tracked back to the permit.",
    "benefits": [
      {
        "title": "Two people, not one",
        "text": "The person who verifies is not the person who isolated."
      },
      {
        "title": "Linked to the permit",
        "text": "The permit to work gate checks isolations before work can start."
      },
      {
        "title": "Clear removal",
        "text": "De-isolation is recorded so equipment is not returned to service by mistake."
      }
    ],
    "capabilities": [
      "Isolation points with method and location",
      "Second-person verification",
      "Permit to work gate",
      "De-isolation record",
      "Bypasses of safety systems tracked with approvals"
    ],
    "industries": [
      "oil-and-gas",
      "chemical",
      "mining",
      "manufacturing"
    ],
    "related": [
      "permit-to-work-software",
      "lockout-tagout-software",
      "gas-testing-software"
    ],
    "faqs": [
      {
        "q": "Is this the same as lockout tagout?",
        "a": "Same idea at process plant scale. Machine-level LOTO procedures have their own page."
      }
    ],
    "keywords": [
      "isolation management software",
      "isolation certificate",
      "energy isolation",
      "process isolation",
      "permit to work isolation",
      "isolation verification"
    ]
  },
  {
    "slug": "gas-testing-software",
    "name": "Gas Testing Log",
    "summary": "Gas tests recorded against the permit, with a check that the detector passed its bump test.",
    "title": "Gas Testing Log & Bump Test Checks | SafeTrack Pro",
    "description": "Gas testing log: oxygen, LEL, H2S and CO readings against limits, linked to the permit, with no test accepted from a detector that missed its bump test.",
    "h1": "Gas tests you can trust, from detectors that were checked",
    "lead": "Record each gas test against the permit. Readings are checked against the limits, and a test is not accepted from a detector that missed its bump test.",
    "benefits": [
      {
        "title": "Bump test checked",
        "text": "A detector that missed its bump test cannot be used for a test."
      },
      {
        "title": "Limits applied",
        "text": "Oxygen, flammable gas, H2S and CO checked against entry limits, with the reasons for a fail."
      },
      {
        "title": "Linked to the work",
        "text": "The permit shows the latest test and who did it."
      }
    ],
    "capabilities": [
      "Gas test readings per permit",
      "Detectors from the equipment register; a passing bump test or calibration in the last 24 hours is needed",
      "Readings checked against entry limits; pass or fail with the reasons",
      "Free confined space gas test checker on the website",
      "Fixed detector readings from connected sensors"
    ],
    "industries": [
      "oil-and-gas",
      "chemical",
      "maritime",
      "mining"
    ],
    "related": [
      "isolation-management-software",
      "enclosed-space-entry-software",
      "permit-to-work-software"
    ],
    "faqs": [
      {
        "q": "Is there a free version?",
        "a": "Yes, the free confined space gas test checker on our free tools page checks readings against entry limits."
      }
    ],
    "keywords": [
      "gas testing log",
      "gas test record",
      "bump test log",
      "LEL test",
      "H2S monitoring",
      "confined space gas test",
      "atmospheric testing"
    ]
  },
  {
    "slug": "dropped-objects-software",
    "name": "Dropped Objects (DROPS)",
    "summary": "Dropped object surveys at height, findings ranked by fall energy and people below, fixed before anyone works underneath.",
    "title": "Dropped Objects Survey Software (DROPS) | SafeTrack Pro",
    "description": "Dropped objects software: surveys of items at height, fall energy from mass and height, people below, area coverage and fix tracking for DROPS.",
    "h1": "Things at height found and fixed before they fall",
    "lead": "Survey each area for items that could fall: no secondary retention, loose fixings, corrosion, untethered tools or materials near an open edge. Each finding shows its fall energy and priority, and areas not surveyed recently are flagged.",
    "benefits": [
      {
        "title": "Priority by consequence",
        "text": "Fatal-potential findings with people below come first."
      },
      {
        "title": "Fall energy shown",
        "text": "Mass and height give the energy in joules."
      },
      {
        "title": "Coverage tracked",
        "text": "Areas not surveyed for too long are listed."
      }
    ],
    "capabilities": [
      "Surveys by area with findings",
      "Issues including no secondary retention, loose fixings, corrosion, untethered tools, materials at open edges, no toe boards or debris nets, no exclusion zone below",
      "Energy from mass and height; consequence from the DROPS calculator",
      "Fix tracking with notes",
      "Used by oil and gas and construction"
    ],
    "industries": [
      "oil-and-gas",
      "construction",
      "maritime",
      "mining"
    ],
    "related": [
      "simops-management-software",
      "site-check-software",
      "trade-clash-lookahead-software"
    ],
    "faqs": [
      {
        "q": "What is DROPS?",
        "a": "An industry programme for preventing dropped objects. The consequence is read from the DROPS calculator using mass and height."
      }
    ],
    "keywords": [
      "dropped objects",
      "DROPS survey",
      "dropped object prevention",
      "tool tethering",
      "objects at height",
      "falling objects",
      "DROPS calculator"
    ]
  },
  {
    "slug": "racking-inspection-software",
    "name": "Racking Inspection",
    "summary": "Pallet racking damage recorded with green, amber and red levels, offloading and repair deadlines.",
    "title": "Pallet Racking Inspection Software | SafeTrack Pro",
    "description": "Racking inspection software: damage graded green, amber or red; amber offloaded and repaired within 4 weeks or escalated; red offloaded and isolated.",
    "h1": "Racking damage that cannot be ignored",
    "lead": "Record damage to uprights and beams with its level. Amber damage means offload and repair within four weeks, or it becomes red; red means offload and isolate the bay now.",
    "benefits": [
      {
        "title": "Traffic light levels",
        "text": "Green, amber and red, with the action for each."
      },
      {
        "title": "Deadlines enforced",
        "text": "Amber not repaired in four weeks escalates to red."
      },
      {
        "title": "Proof of repair",
        "text": "Repairs recorded with date and who did them."
      }
    ],
    "capabilities": [
      "Damage reports by location and component",
      "Green, amber, red with actions",
      "Four-week amber repair deadline and escalation",
      "Repair records",
      "Forklift zone and near-miss links"
    ],
    "industries": [
      "manufacturing",
      "chemical"
    ],
    "related": [
      "forklift-safety-software",
      "safety-inspection-software",
      "machine-guarding-software"
    ],
    "faqs": [
      {
        "q": "Is this SEMA?",
        "a": "It uses a green, amber and red approach like common racking guidance. Your racking supplier's limits come first."
      }
    ],
    "keywords": [
      "racking inspection software",
      "pallet racking inspection",
      "rack damage",
      "SEMA racking inspection",
      "warehouse racking safety",
      "racking inspection checklist"
    ]
  },
  {
    "slug": "forklift-safety-software",
    "name": "Forklift & Pedestrian Safety",
    "summary": "Forklift zones, near misses between people and trucks, and whether the controls you added are working.",
    "title": "Forklift Safety & Pedestrian Separation Software | SafeTrack Pro",
    "description": "Forklift safety software: zones and blind corners, near misses between people and trucks, control effect before and after, and proximity alerts.",
    "h1": "Keep people and forklifts apart, and prove it works",
    "lead": "Record forklift zones, blind corners and crossings, and log near misses between people and trucks. After a control is added, the events before and after show whether it worked.",
    "benefits": [
      {
        "title": "Controls proven",
        "text": "Compare events in the 30 days before and after a control."
      },
      {
        "title": "Advice where needed",
        "text": "Blind corners get separation advice such as mirrors, warning lights and stop-and-sound rules."
      },
      {
        "title": "Connected alerts",
        "text": "Proximity and collision-avoidance systems can send events automatically."
      }
    ],
    "capabilities": [
      "Forklift zones and hazard points",
      "Near-miss log between people and trucks",
      "Control effect before and after",
      "Separation advice for blind corners",
      "Proximity system events (forklifts, telehandlers, dumpers and more)"
    ],
    "industries": [
      "manufacturing",
      "chemical",
      "construction"
    ],
    "related": [
      "racking-inspection-software",
      "machine-guarding-software",
      "ai-camera-monitoring"
    ],
    "faqs": [
      {
        "q": "Can cameras help?",
        "a": "Yes. AI camera monitoring can detect forklifts and people; see the camera page."
      }
    ],
    "keywords": [
      "forklift safety software",
      "pedestrian forklift separation",
      "forklift near miss",
      "warehouse traffic management",
      "forklift pre start checklist",
      "forklift proximity warning"
    ]
  },
  {
    "slug": "machine-guarding-software",
    "name": "Machine Guarding",
    "summary": "Guards registered per machine, bypassed guards flagged as critical, and machine-specific lockout procedures.",
    "title": "Machine Guarding Register & Inspection Software | SafeTrack Pro",
    "description": "Machine guarding software: guards per machine, deficient guarding recorded, critical alerts for bypassed point-of-operation guards and machine lockout procedures.",
    "h1": "Every guard in place, every bypass found",
    "lead": "Register the guards on each machine and record checks. A bypassed guard needs a note, and a bypassed point-of-operation guard raises a critical alert straight away.",
    "benefits": [
      {
        "title": "Critical alerts",
        "text": "A bypassed point-of-operation guard is a critical alert."
      },
      {
        "title": "Bypasses explained",
        "text": "Every bypass needs a reason recorded."
      },
      {
        "title": "Linked to LOTO",
        "text": "Machine-specific lockout procedures sit with the machine."
      }
    ],
    "capabilities": [
      "Guard register per machine",
      "Guard checks with deficient and bypassed states",
      "Critical alert for bypassed point-of-operation guards",
      "Machine lockout procedures",
      "NIOSH lifting equation for manual tasks at the machine"
    ],
    "industries": [
      "manufacturing",
      "chemical"
    ],
    "related": [
      "lockout-tagout-software",
      "safety-inspection-software",
      "forklift-safety-software"
    ],
    "faqs": [
      {
        "q": "Which standard?",
        "a": "Point-of-operation guarding as in OSHA 1910.212. Your machine maker's manual and local law apply."
      }
    ],
    "keywords": [
      "machine guarding",
      "machine guarding inspection",
      "guard bypass",
      "machine safety software",
      "point of operation guarding",
      "machine safeguarding checklist"
    ]
  },
  {
    "slug": "flood-risk-planning-software",
    "name": "Flood Risk Planning",
    "summary": "Flood risk for each site from the rain forecast, permits held on high days and rain questions in pre-task checks.",
    "title": "Flood Risk Planning for Sites & Projects | SafeTrack Pro",
    "description": "Flood risk planning: forecast flood level for each site, high-risk days that hold permits for excavations and low areas, and rain checks before work.",
    "h1": "Know which sites flood before the rain comes",
    "lead": "Add your sites and places at risk. The rain forecast gives each place a flood level for the coming days. Permits for work in low areas or excavations are held on high days, and pre-task checks ask the rain questions.",
    "benefits": [
      {
        "title": "Level per place",
        "text": "High, medium or low for each day, with the rain amount."
      },
      {
        "title": "Work stopped in time",
        "text": "Permits on high days need a supervisor's reason before they start."
      },
      {
        "title": "Crews prepared",
        "text": "Rain questions in Ready Check and flood topics in toolbox talks."
      }
    ],
    "capabilities": [
      "Places with flood risk notes",
      "Daily flood level from the rain forecast",
      "Permit gate on high and medium days",
      "Ready Check rain questions",
      "Today board entries and flood analysis charts"
    ],
    "industries": [
      "construction",
      "mining",
      "oil-and-gas"
    ],
    "related": [
      "weather-safety-alerts",
      "satellite-environmental-monitoring",
      "permit-to-work-software"
    ],
    "faqs": [
      {
        "q": "Where does the forecast come from?",
        "a": "From a weather forecast service for each place. It is a forecast, not a guarantee; follow local warnings."
      }
    ],
    "keywords": [
      "flood risk assessment",
      "flood planning construction",
      "flood emergency plan",
      "rain forecast site",
      "flood risk software",
      "heavy rain safety"
    ]
  },
  {
    "slug": "weather-safety-alerts",
    "name": "Weather Safety Alerts",
    "summary": "Heat, cold, wind, storms and air quality turned into actions for outdoor work, with an AI briefing for the crew.",
    "title": "Weather Safety Alerts for Outdoor Work & Lifting | SafeTrack Pro",
    "description": "Weather safety for outdoor work: heat index and WBGT estimate, Gulf midday bans, wind chill, gusts against today's lifts, storms and air quality.",
    "h1": "The weather, turned into what the crew must do today",
    "lead": "See the risk from heat, cold, wind, storms and air quality for your site today and tomorrow, with the measures to take. Approved lifts for today are checked against their wind limits.",
    "benefits": [
      {
        "title": "Heat and cold",
        "text": "Heat index, a WBGT estimate, midday bans in the Gulf and wind chill bands."
      },
      {
        "title": "Lifts and wind",
        "text": "Gusts compared with each approved lift's wind limit."
      },
      {
        "title": "A briefing in seconds",
        "text": "An AI briefing with toolbox points and supervisor actions."
      }
    ],
    "capabilities": [
      "Heat index and OSHA heat risk levels",
      "WBGT estimate for shade",
      "Midday outdoor-work bans for Qatar, UAE, Saudi Arabia, Kuwait and Oman",
      "Wind chill and frostbite bands",
      "Gusts against today's lift plans",
      "Air quality index",
      "AI briefing for the toolbox talk"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining",
      "maritime"
    ],
    "related": [
      "heat-stress-management-software",
      "flood-risk-planning-software",
      "lift-planning-software"
    ],
    "faqs": [
      {
        "q": "Is the WBGT measured?",
        "a": "The weather page gives an estimate for shade. Use the heat stress page with a WBGT meter for decisions near a limit."
      }
    ],
    "keywords": [
      "weather alerts construction",
      "weather safety app",
      "wind speed crane",
      "heat index work",
      "outdoor work weather",
      "storm safety work",
      "air quality alerts work"
    ]
  },
  {
    "slug": "environmental-management-software",
    "name": "Environmental Management",
    "summary": "Run your environmental management system: monitoring schedules, dust and complaints, incidents, GHG, legal register and ISO 14001 reports.",
    "title": "Environmental Management System (EMS) Software | SafeTrack Pro",
    "description": "Environmental management system software for ISO 14001: sampling schedules, missed samples, dust, complaints, incidents, GHG, legal register and reports.",
    "h1": "Environmental management system software for ISO 14001",
    "lead": "Run your environmental management system in one place. Plan every sample and reading your permits ask for, and see which were missed. Track dust deposition and community complaints, and record environmental incidents. Keep the legal register and greenhouse gas inventory, and build ISO 14001 reports from the same data.",
    "benefits": [
      {
        "title": "No missed samples",
        "text": "Sampling points with frequency and permit limits, reminders, overdue alerts, missed samples and 12-month baselines."
      },
      {
        "title": "Compliance you can show",
        "text": "A legal register with evaluations where a gap raises a CAPA, and a greenhouse gas inventory using published emission factors."
      },
      {
        "title": "Reports from real data",
        "text": "ISO 14001, inspection and EIA-style reports as PDF, Word and Excel, built from the records you keep."
      }
    ],
    "capabilities": [
      "ISO 14001 readiness by clause: what is in place, what needs attention and the evidence behind each clause",
      "Aspects and impacts register with severity x likelihood significance, legal links and operational controls",
      "Context, interested parties, scope and policy records",
      "Environmental objectives with targets, progress and actions",
      "Internal EMS audits on a clause checklist; findings become tracked corrective actions",
      "Management review with the required inputs gathered from your records",
      "Monitoring schedule with due and missed samples and permit limits",
      "Dust deposition (dustfall) and noise monitoring",
      "Community complaints with response deadlines and outcomes",
      "Environmental incidents and spills, linked to CAPA",
      "Air and water quality records and analysis",
      "Greenhouse gas inventory and targets with published emission factors",
      "Legal register with compliance evaluations",
      "ISO 14001 and EIA-style reports as PDF, Word and Excel",
      "Satellite monitoring and ESG reporting modules"
    ],
    "industries": [
      "mining",
      "construction",
      "oil-and-gas",
      "chemical",
      "manufacturing"
    ],
    "related": [
      "air-water-quality-monitoring-software",
      "satellite-environmental-monitoring",
      "esg-reporting-software"
    ],
    "faqs": [
      {
        "q": "What is an environmental management system (EMS)?",
        "a": "An EMS is the way an organization plans, monitors and improves its environmental performance: its legal duties, monitoring, incidents, objectives and records. ISO 14001 is the best-known standard for it."
      },
      {
        "q": "Does it support ISO 14001?",
        "a": "Yes. It holds the records an ISO 14001 system is built on. These are context and interested parties, scope and policy, aspects and impacts with significance, and the legal register with compliance evaluations. Objectives, monitoring, internal audits, management review and corrective actions are there too. A readiness view shows each clause and its evidence. Certification itself is done by an accredited certification body."
      },
      {
        "q": "Can I use my own permit limits?",
        "a": "Yes. Each sampling point takes the limits from your permit, and readings are compared with them."
      },
      {
        "q": "Does it connect to sensors?",
        "a": "Yes. Connected sensors can send readings to SafeTrack, checked against your limits, with an alert when a limit is exceeded. Manual samples sit alongside them."
      }
    ],
    "keywords": [
      "environmental management system",
      "environmental management system software",
      "EMS software",
      "ISO 14001 software",
      "environmental management systems iso 14001",
      "aspects and impacts register",
      "ISO 14001 internal audit software",
      "environmental management software",
      "environmental compliance software",
      "environmental monitoring schedule",
      "community complaints register",
      "environmental incident reporting"
    ]
  },
  {
    "slug": "lifting-equipment-inspection-software",
    "name": "Lifting Equipment & Rigging Inspection",
    "summary": "Slings, shackles, spreaders and hooks registered with inspection dates, checked in the lift plan, and taken out of service when defective.",
    "title": "Lifting Equipment & Rigging Inspection Software | SafeTrack Pro",
    "description": "Lifting equipment and rigging inspection: accessories with due dates and QR tags, checks in the 3D lift plan, defective gear taken out of service.",
    "h1": "Rigging checked before every lift",
    "lead": "Keep slings, shackles, spreader beams and hooks in the equipment register with their inspection dates and QR tags. Before the lift, the rigging is checked part by part in the 3D lift plan; a defect is linked to the register item and can take it out of service.",
    "benefits": [
      {
        "title": "Registered and tagged",
        "text": "Each accessory has a QR tag and its inspection status."
      },
      {
        "title": "Checked in the plan",
        "text": "Hook, slings, spreader and load checked in the 3D model, saved with the lift plan."
      },
      {
        "title": "Out of service in one step",
        "text": "A supervisor can take defective gear out of service from the lift plan."
      }
    ],
    "capabilities": [
      "Lifting accessories in the equipment register with inspection due dates",
      "QR tags; status from the last inspection",
      "Rigging checks in the 3D lift plan: checked, defect, fixed",
      "Defects linked to register items; supervisors alerted",
      "Practice runs recorded and replayed for briefings"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "manufacturing",
      "maritime",
      "mining"
    ],
    "related": [
      "lift-planning-software",
      "crane-load-chart-software",
      "scan-before-use-equipment-verification"
    ],
    "faqs": [
      {
        "q": "Does it set inspection intervals?",
        "a": "You set the interval per item in the equipment register, following your local rules (for example LOLER in the UK)."
      }
    ],
    "keywords": [
      "lifting equipment inspection",
      "rigging inspection checklist",
      "sling inspection",
      "LOLER inspection software",
      "lifting gear register",
      "shackle inspection",
      "crane rigging check"
    ]
  },
  {
    "slug": "enterprise-ehs-software",
    "name": "Enterprise Security & Admin",
    "summary": "Company single sign-on, automatic user provisioning, custom roles, a tamper-evident audit trail, API keys and webhooks.",
    "title": "Enterprise EHS Software: SSO, SCIM, Audit Trail, API | SafeTrack",
    "description": "Enterprise EHS software with company single sign-on (SAML and OpenID Connect), SCIM provisioning, custom roles, a tamper-evident audit trail and an API.",
    "h1": "Enterprise EHS Software Your IT Team Can Approve",
    "lead": "Sign-in with your company identity provider, people added and removed by your directory, access set area by area, every change recorded, and your own systems connected through keys and webhooks. All of it is set up by your company administrator in Settings, without a support ticket.",
    "benefits": [
      {
        "title": "Sign-in your IT team controls",
        "text": "Single sign-on with SAML 2.0 or OpenID Connect on email domains you prove you own. Make it required for your staff; administrators keep a password and two-factor code as the way back in."
      },
      {
        "title": "Leavers lose access the same day",
        "text": "SCIM 2.0 lets your directory create, update and switch off accounts. Switching someone off ends all their sessions at once."
      },
      {
        "title": "Proof of who changed what",
        "text": "Every change, refused action and data export is recorded with the person, time and address. Entries cannot be edited or deleted, and each one is chained to the one before."
      }
    ],
    "capabilities": [
      "Company single sign-on: SAML 2.0 or OpenID Connect, DNS-verified email domains, a test sign-in that changes nothing, and an option to make SSO required",
      "Accounts created on first sign-in (optional) and identity-provider groups mapped to roles",
      "SCIM 2.0 user provisioning: create, update, switch off; every session ends when someone is switched off",
      "Custom roles: no access, view, add and change, or full access, set area by area and enforced on every request",
      "Tamper-evident audit trail with filters, CSV export and a check that the chain is intact",
      "One structure of regions, sites and areas, with open work rolled up per site across modules",
      "Bulk import of people, sites, equipment and contractors from CSV or Excel, checked row by row before saving",
      "API keys limited to the areas you choose, and signed webhooks with retries and a delivery log",
      "Network rules: allow your staff and API keys only from your office or VPN addresses",
      "Public service status page with 90 days of uptime"
    ],
    "industries": [
      "construction",
      "oil-and-gas",
      "mining",
      "manufacturing"
    ],
    "related": [
      "ehs-software",
      "compliance-management-software",
      "document-control-software",
      "contractor-management-software"
    ],
    "faqs": [
      {
        "q": "Which identity providers work with your single sign-on?",
        "a": "Any identity provider that supports SAML 2.0 or OpenID Connect, which includes the common cloud directories. You prove your email domain with a DNS TXT record, connect the provider in Settings, run a test sign-in and then turn it on."
      },
      {
        "q": "What happens if our identity provider has an outage?",
        "a": "Company administrators can always sign in with their password and two-factor code, so they can turn single sign-on off or change it until the provider is back."
      },
      {
        "q": "Do you support automatic user provisioning?",
        "a": "Yes, through SCIM 2.0 from any directory that supports it. People are created, updated and switched off from your directory, and switching someone off ends all their sessions. Company administrators are managed in SafeTrack, not by SCIM."
      },
      {
        "q": "Can we limit what a contractor supervisor or auditor can see?",
        "a": "Yes. Custom roles give each area (incidents, documents, permits, lifting and more) a level from no access to full access. The server checks the role on every request, and ready-made starting points include a read-only auditor and a contractor supervisor."
      },
      {
        "q": "Can we connect SafeTrack to our ERP, HR or BI systems?",
        "a": "Yes. API keys reach only the areas you choose and every change made with one is in the audit trail. Webhooks send a signed notification when something changes, with retries and a delivery log."
      },
      {
        "q": "Which plan includes these features?",
        "a": "Company single sign-on, SCIM provisioning, custom roles, API keys, webhooks and network rules are part of the Enterprise plan. See the pricing page or contact us for a quote."
      }
    ],
    "keywords": [
      "enterprise EHS software",
      "EHS software SSO",
      "SAML single sign-on safety software",
      "SCIM provisioning",
      "safety software audit trail",
      "role-based access EHS",
      "EHS software API",
      "HSE software webhooks"
    ]
  },
  {
    "slug": "aviation-safety-management-system",
    "name": "Aviation Safety Management System (SMS)",
    "summary": "SMS software on the ICAO framework: occurrence and hazard reports, an ICAO risk matrix hazard register, safety performance indicators and readiness by element.",
    "title": "Aviation Safety Management System (SMS) Software | SafeTrack",
    "description": "Aviation SMS software on the ICAO framework: confidential occurrence and hazard reporting, a 5 x 5 risk matrix hazard register, SPIs with alert levels and CAPA.",
    "h1": "Aviation safety management system (SMS) software",
    "lead": "Run your SMS on the four ICAO components: policy and accountabilities, safety risk management, safety assurance and promotion. Staff report occurrences and hazards from any device, the safety team rates risks on the ICAO matrix, and indicators warn you when performance drifts.",
    "benefits": [
      {
        "title": "Reporting people trust",
        "text": "Confidential reports show the reporter only to the safety manager; anonymous reports keep no name at all. Accidents and serious incidents are flagged for mandatory reporting to your authority."
      },
      {
        "title": "Risk on the ICAO matrix",
        "text": "Probability 1 to 5 and severity A to E give each hazard its index, such as 4B. Intolerable risks cannot be saved without mitigations or closed until the residual rating is lower."
      },
      {
        "title": "Indicators that warn you",
        "text": "Each safety performance indicator has a target and alert levels at the baseline mean plus 1, 2 and 3 standard deviations, with counts taken from your reports."
      }
    ],
    "capabilities": [
      "SMS readiness by ICAO element, with the evidence behind each one",
      "Occurrence and hazard reports with common-taxonomy categories (runway incursion, birdstrike, ground collision and more) and flight phase",
      "Confidential or anonymous reporting; the safety manager is notified",
      "Mandatory reports tracked until the date and reference sent to the authority are recorded",
      "Hazard register on the ICAO 5 x 5 risk matrix with mitigations and residual risk",
      "Reports linked to hazards; corrective actions tracked in CAPA",
      "Safety performance indicators with targets, alert levels and monthly rates",
      "Accountable executive, safety manager, SMS manual, safety policy and emergency response plan records",
      "Training records, toolbox talks and inspections from the rest of the platform"
    ],
    "industries": [
      "aviation"
    ],
    "related": [
      "incident-reporting-software",
      "anonymous-safety-reporting",
      "capa-software",
      "safety-inspection-software"
    ],
    "faqs": [
      {
        "q": "What is an aviation safety management system?",
        "a": "An SMS is the organised way an aviation organisation finds hazards, assesses and controls the risks, checks that the controls work and keeps improving. ICAO Annex 19 and Doc 9859 describe it in four components: safety policy and objectives, safety risk management, safety assurance and safety promotion."
      },
      {
        "q": "Does it use the ICAO risk matrix?",
        "a": "Yes. Probability is rated 1 (extremely improbable) to 5 (frequent) and severity A (catastrophic) to E (negligible). Each combination is intolerable, tolerable or acceptable, following the ICAO Safety Management Manual."
      },
      {
        "q": "Can staff report anonymously?",
        "a": "Yes. Staff choose confidential, where only the safety manager sees who reported, or anonymous, where no name is stored."
      },
      {
        "q": "Which organisations is it for?",
        "a": "Airlines and air operators, maintenance organisations, aerodromes, ground handlers and flight schools that need an SMS. It does not replace approval of your SMS by your civil aviation authority."
      }
    ],
    "keywords": [
      "aviation safety management system",
      "SMS aviation",
      "aviation SMS software",
      "safety management system aviation",
      "FAA SMS",
      "ICAO SMS",
      "aviation safety management",
      "air safety management system",
      "aviation hazard reporting"
    ]
  },
  {
    "slug": "equipment-maintenance-tracking-software",
    "name": "Equipment Maintenance Tracking",
    "summary": "Service plans by days or engine hours, hour-meter readings and a service log, tied to the QR safety tag so overdue critical servicing stops use.",
    "title": "Equipment Maintenance Tracking Software | SafeTrack",
    "description": "Track plant and equipment servicing by days or engine hours. Hour meters, service log with parts and cost, and a QR tag that says do not use when overdue.",
    "h1": "Equipment maintenance tracking software",
    "lead": "Keep every machine, tool and vehicle on its service plan. Set intervals in days, in hours run, or both; operators record the hour meter from a phone; fitters log the work, parts and cost. When a critical service is overdue, the item's QR tag says do not use until it is done.",
    "benefits": [
      {
        "title": "Days or hours, whichever comes first",
        "text": "A 250-hour service and a yearly brake test can sit on the same excavator. Each plan shows when it is next due and turns overdue on the date or the meter reading."
      },
      {
        "title": "The tag tells the truth",
        "text": "Overdue servicing shows on the equipment's QR tag. Mark a plan critical and the tag says do not use until the service is recorded."
      },
      {
        "title": "One list for the workshop",
        "text": "The company due list puts overdue critical services first, then other overdue and soon-due work, across every site."
      }
    ],
    "capabilities": [
      "Service plans per item by calendar days, engine hours, or both",
      "Hour-meter readings from a phone; readings cannot go backwards unless the meter was replaced",
      "Service log with work done, parts, cost and who did it; the plan resets when the service is recorded",
      "Critical plans block use on the QR safety tag when overdue",
      "Company-wide due list: overdue and due within two weeks or close on hours",
      "Equipment register with inspections, certificates and out-of-service tags",
      "Full history on each item: inspections, meter readings, services and status changes",
      "Overdue counts in safety KPIs and the Today on site board"
    ],
    "industries": [
      "construction",
      "mining",
      "manufacturing"
    ],
    "related": [
      "scan-before-use-equipment-verification",
      "lifting-equipment-inspection-software",
      "safety-inspection-software",
      "capa-software"
    ],
    "faqs": [
      {
        "q": "Can a service be due by hours and by date?",
        "a": "Yes. Give both intervals and the plan is due at whichever comes first, for example every 250 hours or every 90 days."
      },
      {
        "q": "Who can record what?",
        "a": "Operators and other staff can record the hour meter. Supervisors and admins add service plans and sign off services."
      },
      {
        "q": "What happens when a meter is replaced?",
        "a": "Tick that the meter was replaced. The new reading is accepted and each plan keeps the hours already run since its last service."
      },
      {
        "q": "Is this a full computerised maintenance system?",
        "a": "It covers service plans, meter readings, a service log and costs tied to safety tags. It does not manage spare-parts stock or purchase orders."
      }
    ],
    "keywords": [
      "equipment maintenance tracking software",
      "construction equipment maintenance software",
      "equipment tracking software",
      "plant maintenance software",
      "heavy equipment maintenance software",
      "fleet and equipment service log",
      "equipment service reminders",
      "hour meter maintenance tracking"
    ]
  },
  {
    "slug": "hearing-conservation-software",
    "name": "Noise Exposure & Hearing Conservation",
    "summary": "Noise exposure by task on the EU and OSHA methods, a hearing protector check, and audiograms that flag standard threshold shifts and recordable hearing loss.",
    "title": "Hearing Conservation & Noise Exposure Software | SafeTrack",
    "description": "Work out daily noise exposure (LEX,8h and OSHA TWA), check hearing protectors and track audiograms with automatic standard threshold shift detection.",
    "h1": "Noise exposure and hearing conservation software",
    "lead": "Enter the measured level and hours for each task and see the daily exposure against the EU action values and the OSHA action level and PEL. People at 85 dB(A) or more join the hearing programme, and every audiogram is compared with their baseline.",
    "benefits": [
      {
        "title": "Both methods at once",
        "text": "LEX,8h with the 80 / 85 / 87 dB(A) values, and the OSHA dose and TWA with the 85 action level and 90 PEL, from the same measurements."
      },
      {
        "title": "Protectors that fit the noise",
        "text": "The protector rating is derated and the level at the ear is shown, with a warning for too little protection and for over-protection under 70 dB(A)."
      },
      {
        "title": "Hearing shifts caught early",
        "text": "Each audiogram is compared with the baseline at 2, 3 and 4 kHz. A standard threshold shift, the 21-day notice and the OSHA recordable test are tracked for you."
      }
    ],
    "capabilities": [
      "Task-based noise assessments by job or area with the people exposed",
      "EU LEX,8h with lower and upper action values and the exposure limit; peak dB(C) bands",
      "OSHA dose and TWA for the action level (80 dB threshold) and the PEL (90 dB threshold)",
      "Hearing protector check from the NRR with the OSHA derating",
      "Baseline, annual and retest audiograms from 500 to 6000 Hz",
      "Standard threshold shift and OSHA recordable flags, with the 21-day written notice",
      "Revised baseline after a persistent shift; yearly test due dates",
      "Only safety staff and the worker see audiogram results"
    ],
    "industries": [
      "manufacturing",
      "construction",
      "mining"
    ],
    "related": [
      "osha-300-log-software",
      "safety-inspection-software",
      "training-matrix-software",
      "capa-software"
    ],
    "faqs": [
      {
        "q": "Does it apply an age correction to audiograms?",
        "a": "No. OSHA allows age correction but does not require it, so shifts are worked out on the measured values. Your audiologist can still review each result."
      },
      {
        "q": "Can workers see their own results?",
        "a": "Yes. A worker sees only their own audiograms; safety staff see the whole programme."
      },
      {
        "q": "Which noise levels need hearing protection?",
        "a": "Under the EU directive, protectors must be available from 80 dB(A) and worn from 85 dB(A). Under OSHA, a hearing conservation programme is needed at an 8-hour TWA of 85 dB(A)."
      },
      {
        "q": "Does it measure noise?",
        "a": "No. Enter readings from your sound level meter or dosimeter; the software works out the exposure and what to do."
      }
    ],
    "keywords": [
      "hearing conservation software",
      "noise exposure calculator",
      "noise dose calculator",
      "OSHA hearing conservation program",
      "audiometric testing software",
      "standard threshold shift calculator",
      "LEX 8h calculator",
      "occupational noise exposure"
    ]
  },
  {
    slug: 'construction-document-control-software',
    name: 'Construction Document Control',
    summary: 'Drawing register with revisions and review codes, transmittals that recipients confirm, and RFIs the designer answers through a link.',
    title: 'Construction Document Control Software: Drawings & RFIs',
    description:
      'Construction document control: drawing register with revisions and A-D review codes, transmittals with receipt links, old-revision holders and RFIs answered by link.',
    h1: 'Construction document control: the right drawing on site, every time',
    lead:
      'Keep every drawing and document in one register with one current revision. Send revisions on transmittals that each recipient opens and confirms, see who still holds an old revision, and let the designer answer RFIs through a link without an account.',
    benefits: [
      { title: 'One current revision', text: 'Issuing a new revision supersedes the old one. Anyone signed in to your company can type the number and revision from a printed title block and see at once if it is still current.' },
      { title: 'Proof of who received what', text: 'Each recipient gets a personal link to download the files and confirm receipt with their name, and you can send reminders to those who have not confirmed.' },
      { title: 'Old prints found before they are built from', text: 'The register shows recipients who were sent an older revision and never the current one, and their transmittal page says the revision was replaced.' }
    ],
    capabilities: [
      'Drawing and document register by discipline and type, with unique numbers per company',
      'Revisions with status (work in progress, for review, for information, tender, for construction, as built, void); a new revision supersedes the previous one',
      'For construction and as-built revisions need a file; downloads of superseded files are marked SUPERSEDED in the file name',
      'Review codes A to D; codes B and C need comments, and A or B cannot be self-approved when another staff member can review',
      '"Is this drawing current?" check by number and revision',
      'Transmittals with purpose; "for construction" transmittals only send construction revisions not coded C, and superseded revisions are refused unless you confirm',
      'Per-recipient links (valid 120 days) to download and confirm receipt, with reminders',
      'List of people still holding an old revision, on the register, the document and the summary',
      'RFIs raised by any member of your company, with files, a needed-by date and an e-mailed answer link for the designer',
      'Designer answers once through the link, can attach files and mark cost, time or drawing revision impact; staff are notified',
      'File types checked on upload and a SHA-256 fingerprint kept for each revision file'
    ],
    industries: ['construction'],
    related: ['document-control-software', 'construction-site-diary-software', 'design-risk-register-software'],
    faqs: [
      { q: 'Do subcontractors or designers need an account?', a: 'No. Transmittal recipients and RFI designers use a personal link sent by e-mail. They can see only what was sent to them, and the link pages are not indexed by search engines.' },
      { q: 'How do I know nobody is building from an old drawing?', a: 'The register lists recipients who were sent an older revision and not the current one. On site, type the number and revision from the printed title block into the check to see if it is still current.' },
      { q: 'What do the review codes A to D mean?', a: 'They record the reviewer\'s decision on a submitted revision. Codes B and C need written comments, and a "for construction" transmittal will not send a revision coded C.' },
      { q: 'Who can raise an RFI?', a: 'Any member of your company. Staff send it to the designer, follow the needed-by date and close it once the answer is accepted.' }
    ],
    keywords: ['construction document control software', 'drawing register software', 'drawing revision control', 'document transmittal software', 'construction transmittal', 'RFI software construction', 'request for information construction', 'drawing management software', 'superseded drawings', 'construction document management']
  }
];

/* ============================================================
   INDUSTRY PAGES   ->  /industries/<slug>
   ============================================================ */
export const INDUSTRIES = [
  {
    "slug": "healthcare",
    "name": "Healthcare",
    "title": "Healthcare HSE Software | SafeTrack Pro Global",
    "description": "Healthcare and hospital safety software: lab safety, sharps injury log with the PEP clock, biological agents, infection control, patient safety events and staff safety.",
    "lead": "Staff and patient safety for hospitals, clinics and laboratories, with a lab safety module that tracks every exposure against the post-exposure window.",
    "tags": [
      "Lab Safety",
      "Sharps Injuries",
      "Infection Control",
      "Patient Safety",
      "Staff Safety"
    ],
    "highlights": [
      "Sharps injury log with the OSHA fields",
      "Post-exposure decision tracked against the 72-hour window",
      "Biological agent register by risk group",
      "Biosafety cabinet, fume hood, autoclave and eyewash checks",
      "Templates covering HIPAA and Joint Commission topics",
      "Clinical incident reporting"
    ],
    "modules": [
      "laboratory-safety-software",
      "incident-reporting-software",
      "safety-inspection-software",
      "capa-software",
      "document-control-software",
      "sds-management-software",
      "psychosocial-risk-software"
    ],
    "compliance": [
      "hipaa"
    ],
    "faqs": [
      {
        "q": "What does it cover for hospitals and clinics?",
        "a": "Staff and patient safety: incident reporting, inspections, corrective actions, document control and SDS records. The laboratory module adds a sharps injury log, exposures and a biological agent register. It also has checks of cabinets, fume hoods, autoclaves and eyewash stations."
      },
      {
        "q": "How are needlestick and blood exposures handled?",
        "a": "Each exposure is logged with the OSHA sharps log fields. The post-exposure decision is tracked against a 72-hour window, so a missed decision shows up while there is still time to act."
      },
      {
        "q": "Can it track biological agents and lab equipment?",
        "a": "Yes. Agents are registered by risk group, and biosafety cabinets, fume hoods, autoclaves and eyewash stations get scheduled checks with QR tags."
      },
      {
        "q": "Is it HIPAA or Joint Commission certified?",
        "a": "No. Templates cover HIPAA and Joint Commission topics to help you prepare, but using them is not certification or accreditation."
      }
    ],
    "keywords": [
      "healthcare safety software",
      "hospital safety software",
      "hospital lab safety",
      "sharps injury log",
      "needlestick reporting",
      "bloodborne pathogens",
      "biosafety",
      "infection control software"
    ]
  },
  {
    "slug": "oil-and-gas",
    "name": "Oil & Gas",
    "title": "Oil & Gas HSE Software | SafeTrack Pro Global",
    "description": "Oil and gas safety software: permits with isolations and gas tests, gas detector bump test gate, shift handover, barrier health, SIMOPS, MOC with PSSR, bypass register and dropped objects (DROPS).",
    "lead": "Process safety tools that stop unsafe work. No gas test with an unchecked detector, no permit closure with isolations in place, and no handover without acknowledgement. You see live which barriers are degraded.",
    "tags": [
      "Process Safety",
      "Permit to Work",
      "Isolations",
      "Gas Testing",
      "DROPS"
    ],
    "highlights": [
      "Isolations verified by a second person and linked to permits",
      "Gas tests blocked unless the detector passed a bump test in the last 24 hours",
      "Shift handover built from what is open now",
      "Barrier health board by area",
      "SIMOPS, management of change with PSSR, bypassed devices",
      "Dropped objects surveys with energy and DROPS consequence"
    ],
    "modules": [
      "permit-to-work-software",
      "lockout-tagout-software",
      "enclosed-space-entry-software",
      "capa-software",
      "safety-inspection-software",
      "chemical-safety-software",
      "simops-management-software",
      "management-of-change-software",
      "isolation-management-software",
      "gas-testing-software",
      "dropped-objects-software",
      "hot-work-permit-software",
      "heat-stress-management-software"
    ],
    "compliance": [
      "osha"
    ],
    "faqs": [
      {
        "q": "How does it stop unsafe work rather than just record it?",
        "a": "Rules are built into the steps. A gas test is refused if the detector has not passed a bump test in the last 24 hours. A permit cannot close while its isolations are still in place. A shift handover needs acknowledgement."
      },
      {
        "q": "Can it manage isolations and permits together?",
        "a": "Yes. Isolations are verified by a second person and linked to the permit, so everyone can see which points are still isolated before work starts or a permit closes."
      },
      {
        "q": "Does it cover process safety beyond permits?",
        "a": "Yes: management of change with pre-start safety review, bypassed safety devices, simultaneous operations, a barrier health board by area and dropped object surveys."
      },
      {
        "q": "Can contractors work in it too?",
        "a": "Contractor firms, their workers and documents are tracked, with pre-qualification, induction and site sign-in, and contractors can upload their own documents through a secure link for review."
      }
    ],
    "keywords": [
      "oil and gas safety software",
      "process safety software",
      "permit to work oil and gas",
      "gas detector bump test log",
      "shift handover software",
      "barrier management",
      "SIMOPS",
      "management of change software",
      "DROPS dropped objects",
      "bypass register",
      "OSHA PSM"
    ]
  },
  {
    "slug": "construction",
    "name": "Construction",
    "title": "Construction HSE Software | SafeTrack Pro Global",
    "description": "Construction safety software: scaffold tags checked before each shift, excavation entry rules from OSHA Subpart P, permits, contractors, inspections, toolbox talks and AI cameras.",
    "lead": "Site tools that decide who may go where. Scaffolds are tagged green, amber or red from their inspections. Excavations stay closed until protection, a way out and a daily competent-person check are in place.",
    "tags": [
      "Scaffolds",
      "Excavations",
      "Permits",
      "Contractors",
      "Inspections"
    ],
    "highlights": [
      "Scaffold tag board: inspected before each shift (OSHA 1926.451(f)(3)) or every 7 days",
      "Excavations: protective system at 1.5 m (5 ft), engineer design over 6.1 m (20 ft)",
      "Way out within 7.6 m (25 ft) and utilities located before entry",
      "Daily competent-person check; rain or a crack stops entry",
      "Contractor approval and gate check",
      "Permits, toolbox talks and AI camera PPE checks"
    ],
    "modules": [
      "safety-inspection-software",
      "permit-to-work-software",
      "capa-software",
      "ai-camera-monitoring",
      "incident-reporting-software",
      "toolbox-talk-generator",
      "ready-check-software",
      "scan-before-use-equipment-verification",
      "site-induction-software",
      "swms-software",
      "construction-document-control-software",
      "heat-stress-management-software",
      "scaffold-inspection-software",
      "excavation-safety-software",
      "hot-work-permit-software",
      "test-and-tag-software",
      "visitor-sign-in-app"
    ],
    "compliance": [
      "osha"
    ],
    "faqs": [
      {
        "q": "What does it do on a construction site?",
        "a": "Permits, inspections, toolbox talks, incident reporting and corrective actions. Site tools decide who may go where: scaffold tags, excavation entry checks, site induction and sign-in, and contractor approval at the gate."
      },
      {
        "q": "How do scaffold tags work?",
        "a": "Each scaffold shows green, amber or red from its latest inspection. It needs an inspection before each shift or at least every 7 days, and a failed or missing inspection turns the tag red."
      },
      {
        "q": "Can it plan crane lifts?",
        "a": "Yes. Lift plans include load and rigging calculations, a 3D view of the crane on the real site and checks of the clearance around buildings and power lines."
      },
      {
        "q": "Does it track plant and equipment?",
        "a": "Every item gets a QR safety tag that shows its inspection, certificate and service state. Service plans can run on days or engine hours, and a critical overdue service makes the tag say do not use."
      },
      {
        "q": "Is it a construction safety management system?",
        "a": "Yes. It runs the safety side of site management: permits, inspections, scaffold and excavation checks, inductions and sign-in. It also covers contractor approval, toolbox talks, incidents and corrective actions, with records an auditor can follow. It does not do scheduling or estimating."
      }
    ],
    "keywords": [
      "construction safety software",
      "scaffold tag system",
      "scaffold inspection app",
      "excavation safety",
      "trench safety OSHA",
      "competent person inspection",
      "contractor safety management",
      "OSHA 1926",
      "site safety app",
      "construction safety management system",
      "construction safety management systems",
      "construction safety management software",
      "construction site management software",
      "construction site safety software",
      "construction field safety app"
    ]
  },
  {
    "slug": "manufacturing",
    "name": "Manufacturing",
    "title": "Manufacturing HSE Software | SafeTrack Pro Global",
    "description": "Manufacturing and warehouse safety software: machine lockout, guarding assessments, manual handling (NIOSH lifting equation), racking inspections and forklift traffic zones.",
    "lead": "Machine and warehouse tools: lockout with approved procedures, guarding checks, lifting assessments, racking damage graded and followed to repair, and forklift zones.",
    "tags": [
      "Lockout / Tagout",
      "Machine Guarding",
      "Manual Handling",
      "Racking",
      "Forklifts"
    ],
    "highlights": [
      "Machine-specific lockout procedures and lockouts",
      "Machine guarding assessments",
      "Manual handling with the NIOSH lifting equation",
      "Racking damage graded with repair deadlines",
      "Forklift traffic zones and controls",
      "Inspections and equipment QR tags",
      "Noise exposure (EU and OSHA) with audiograms and hearing shift checks",
      "Combustible dust register and 0.8 mm housekeeping checks"
    ],
    "modules": [
      "lockout-tagout-software",
      "safety-inspection-software",
      "capa-software",
      "incident-reporting-software",
      "scan-before-use-equipment-verification",
      "machine-guarding-software",
      "forklift-safety-software",
      "racking-inspection-software",
      "test-and-tag-software",
      "training-matrix-software",
      "hearing-conservation-software",
      "equipment-maintenance-tracking-software"
    ],
    "compliance": [
      "iso-45001"
    ],
    "faqs": [
      {
        "q": "What does it cover in factories and warehouses?",
        "a": "Machine-specific lockout procedures and lockouts, machine guarding assessments, manual handling with the NIOSH lifting equation, racking damage grading with repair deadlines, forklift traffic zones, inspections and equipment tags."
      },
      {
        "q": "How is racking damage handled?",
        "a": "Damage is graded, and each grade sets a deadline for repair or unloading, so damaged bays are followed until they are fixed and checked."
      },
      {
        "q": "Can operators check a machine before use?",
        "a": "Yes. Scanning an item's QR tag shows whether it is safe to use, and service plans by days or engine hours keep maintenance on time."
      },
      {
        "q": "Does it follow ISO 45001?",
        "a": "Its workflows follow ISO 45001 processes such as hazard identification, incident investigation, corrective action and management review. Using the software does not certify your organisation."
      },
      {
        "q": "Does it handle noise and combustible dust?",
        "a": "Yes. Noise assessments give the daily exposure on the EU and OSHA methods, with a hearing protector check. Audiograms flag hearing shifts. Combustible dust areas get housekeeping checks against the 0.8 mm layer rule."
      }
    ],
    "keywords": [
      "manufacturing safety software",
      "machine guarding assessment",
      "lockout tagout",
      "racking inspection software",
      "forklift safety",
      "NIOSH lifting equation",
      "warehouse safety software"
    ]
  },
  {
    "slug": "maritime",
    "name": "Maritime",
    "title": "Maritime HSE Software | SafeTrack Pro Global",
    "description": "Maritime safety software: enclosed space entry log with your atmosphere limits, attendant and rescue checks, entry and rescue drill tracking per vessel (SOLAS III/19), inspections and CAPA.",
    "lead": "Enclosed spaces remain one of the deadliest places on a ship. Log every entry against your own limits, see who is inside, and keep every vessel within its drill interval.",
    "tags": [
      "Enclosed Spaces",
      "Rescue Drills",
      "Inspections",
      "CAPA"
    ],
    "highlights": [
      "Register of enclosed spaces per vessel",
      "Entry refused unless the gas test meets your limits",
      "Attendant, ventilation and rescue equipment required",
      "Entry and rescue drills tracked per vessel",
      "Stop-entry alert to officers"
    ],
    "modules": [
      "enclosed-space-entry-software",
      "safety-inspection-software",
      "capa-software",
      "incident-reporting-software",
      "gas-testing-software",
      "dropped-objects-software",
      "hot-work-permit-software"
    ],
    "compliance": [],
    "faqs": [
      {
        "q": "How does it help with enclosed space entry on ships?",
        "a": "Each vessel has a register of its enclosed spaces. An entry is refused unless the gas test meets the limits you set, and an attendant, ventilation and rescue equipment must be in place first."
      },
      {
        "q": "Can we see who is inside a space?",
        "a": "Yes. Open entries show who is inside and since when, and a stop-entry alert goes to the officers."
      },
      {
        "q": "Does it track drills?",
        "a": "Entry and rescue drills are recorded per vessel and checked against the interval you set, so overdue vessels show up."
      },
      {
        "q": "Is it only for ships?",
        "a": "No. Ports and shipyards use the same tools: hot work permits, gas testing, dropped object surveys, inspections and incident reporting."
      }
    ],
    "keywords": [
      "maritime safety software",
      "ship safety management software",
      "enclosed space entry",
      "SOLAS drill tracking",
      "vessel safety app",
      "ISM code safety"
    ]
  },
  {
    "slug": "aviation",
    "name": "Aviation",
    "title": "Aviation HSE & SMS Software | SafeTrack Pro Global",
    "description": "Aviation SMS and ground safety software: occurrence and hazard reports, ICAO risk matrix, safety indicators, FOD walks, inspections and CAPA.",
    "lead": "Ground operations safety that feeds your SMS: FOD walks and inspections from a phone, hazards reported by anyone, and every action tracked until the fix is proven.",
    "tags": [
      "Ground Safety",
      "FOD",
      "Inspections",
      "CAPA",
      "SMS"
    ],
    "highlights": [
      "Safety management system on the ICAO framework: reports, ICAO risk matrix, indicators",
      "Airside FOD walk checklist",
      "Inspections with photos and automatic actions",
      "Anonymous worker reporting",
      "CAPA with effectiveness checks",
      "Audit pack export"
    ],
    "modules": [
      "aviation-safety-management-system",
      "safety-inspection-software",
      "capa-software",
      "anonymous-safety-reporting",
      "incident-reporting-software"
    ],
    "compliance": [],
    "faqs": [
      {
        "q": "Does it include an aviation SMS?",
        "a": "Yes. Occurrence and hazard reports, a hazard register on the ICAO 5 x 5 risk matrix, safety performance indicators with alert levels and readiness by ICAO element."
      },
      {
        "q": "Can staff report confidentially?",
        "a": "Yes. A confidential report shows the reporter only to the safety manager, and an anonymous report stores no name at all."
      },
      {
        "q": "What about ramp and airside safety?",
        "a": "FOD walks and airside inspections run from a phone with photos, and failed items become tracked corrective actions."
      },
      {
        "q": "Does it replace approval by our authority?",
        "a": "No. It helps you run and evidence your SMS. Your civil aviation authority still accepts or approves the SMS itself."
      }
    ],
    "keywords": [
      "aviation safety software",
      "airside safety",
      "FOD walk checklist",
      "ground handling safety",
      "aviation SMS software"
    ]
  },
  {
    "slug": "mining",
    "name": "Mining",
    "title": "Mining HSE Software | SafeTrack Pro Global",
    "description": "Mining safety software: critical control verification, fit for shift, ground TARP, blast clearance, underground tag board and emergency roll call, dust and silica exposure, fleet pre-start and slope monitoring.",
    "lead": "Tools for the fatal risks in mining. Critical controls are checked in the field, and people are tracked underground with their self-rescuers. Blasts are cleared before firing, dust exposure is compared with the limits, and slopes are watched for acceleration.",
    "tags": [
      "Critical Controls",
      "Underground",
      "Blasting",
      "Dust & Silica",
      "Geotechnical"
    ],
    "highlights": [
      "Critical control verifications with immediate action on failure",
      "Underground tag board: no self-rescuer, no entry; refuge capacity check",
      "Emergency roll call by area and refuge",
      "Respirable dust and silica 8-hour averages with group statistics",
      "Fleet pre-start through the equipment register",
      "Slope and tailings readings with inverse-velocity failure estimate"
    ],
    "modules": [
      "capa-software",
      "safety-inspection-software",
      "lockout-tagout-software",
      "incident-reporting-software",
      "mining-critical-controls",
      "ground-tarp-software",
      "fit-for-shift-assessment",
      "fatigue-management-software",
      "visitor-sign-in-app",
      "emergency-roll-call-app",
      "environmental-management-software"
    ],
    "compliance": [],
    "faqs": [
      {
        "q": "How are critical controls checked?",
        "a": "Supervisors verify critical controls in the field. A failed control needs immediate action, and the failure is tracked until it is fixed."
      },
      {
        "q": "Can it track people underground?",
        "a": "Yes. A tag board shows who is underground and refuses entry without a self-rescuer. Refuge capacity is checked, and an emergency roll call runs by area and refuge."
      },
      {
        "q": "Does it cover dust and ground movement?",
        "a": "Respirable dust and silica results are worked out as 8-hour averages with group statistics. Slope and tailings readings get an inverse-velocity estimate when movement accelerates, with trigger action response plans."
      },
      {
        "q": "Does it handle fatigue and fitness for shift?",
        "a": "Yes. Fit-for-shift checks and fatigue rules flag people who should not start or continue work."
      }
    ],
    "keywords": [
      "mining safety software",
      "critical control management",
      "underground tag board",
      "mine emergency roll call",
      "silica exposure monitoring",
      "blast clearance",
      "TARP ground control",
      "slope monitoring",
      "fit for shift fatigue",
      "MSHA compliance"
    ]
  },
  {
    "slug": "chemical",
    "name": "Chemical",
    "title": "Chemical Industry HSE Software | SafeTrack Pro Global",
    "description": "Chemical plant and laboratory safety software: chemical register, storage compatibility, new-chemical approval, exposure monitoring, Seveso III and OSHA PSM thresholds, spill response and hazardous waste.",
    "lead": "From the store room to the reactor: know what you hold, where, and next to what. Know how much people are exposed to, and how close the site is to a major-hazard threshold.",
    "tags": [
      "Chemical Register",
      "Compatibility",
      "Exposure",
      "Major Hazards",
      "Spills"
    ],
    "highlights": [
      "Chemical register with SDS data and PubChem lookup",
      "Storage compatibility checks",
      "New-chemical approval before purchase",
      "TWA, STEL and mixture exposure results",
      "Seveso III and OSHA PSM threshold screening",
      "Spill response guide and spill reports"
    ],
    "modules": [
      "chemical-safety-software",
      "laboratory-safety-software",
      "lockout-tagout-software",
      "capa-software",
      "safety-inspection-software",
      "sds-management-software",
      "gas-testing-software",
      "isolation-management-software"
    ],
    "compliance": [
      "iso-14001"
    ],
    "faqs": [
      {
        "q": "What does the chemical register hold?",
        "a": "Each chemical with its SDS data, location and quantity. Lookups fill in identifiers and hazard data, and storage compatibility checks flag chemicals that should not be stored together."
      },
      {
        "q": "Can new chemicals be approved before purchase?",
        "a": "Yes. A new chemical goes through an approval step before it is bought, so the hazards and controls are reviewed first."
      },
      {
        "q": "Does it work out exposure?",
        "a": "It compares results with time-weighted average and short-term limits, including mixtures, and shows which results are over."
      },
      {
        "q": "Can it screen for major-hazard thresholds?",
        "a": "Yes. Quantities on site are screened against Seveso III and OSHA PSM thresholds, so you can see how close the site is to a major-hazard duty. This is a screening, not a legal determination."
      }
    ],
    "keywords": [
      "chemical industry safety software",
      "chemical plant safety",
      "chemical inventory",
      "SDS management",
      "chemical compatibility",
      "Seveso III",
      "OSHA PSM",
      "chemical exposure monitoring",
      "spill response"
    ]
  },
  {
    slug: 'education',
    name: 'Education',
    title: 'Education & Campus Safety Software | SafeTrack Pro Global',
    description:
      'Education HSE software for schools, colleges and universities: student and staff safety, campus incidents, emergency drills, facility inspections and safety documents.',
    lead:
      'Campus safety management for schools, universities, and educational institutions with student welfare, emergency preparedness, and facility safety monitoring.',
    tags: ['Student Safety', 'Campus Security', 'Emergency Drills', 'Facility Inspections'],
    highlights: [
      'Aligned with FERPA',
      'Visitor management',
      'Incident reporting',
      'Emergency response plans'
    ],
    modules: [
      'incident-reporting-software',
      'hse-dashboard-software',
      'document-control-software',
      'compliance-management-software'
    ],
    compliance: []
  }
];

/* ============================================================
   COMPLIANCE PAGES   ->  /compliance/<slug>
   ============================================================ */
export const COMPLIANCE_PAGES = [
  {
    slug: 'osha',
    code: 'OSHA',
    name: 'OSHA',
    title: 'OSHA Compliance Software | SafeTrack Pro Global',
    description:
      'OSHA compliance software: injury recordkeeping with OSHA 300 log generation, OSHA-aligned SOPs and JHAs, training tracking, and expiry alerts.',
    h1: 'OSHA Compliance Software',
    about:
      'The Occupational Safety and Health Administration (OSHA) is the US federal agency that sets and enforces workplace safety and health standards. Employers in covered industries must meet requirements for hazard communication, injury and illness recordkeeping, and training. Industry rules apply too, such as 29 CFR 1910 for general industry and 29 CFR 1926 for construction.',
    keyAreas: [
      'Injury and illness recordkeeping, including the OSHA 300 log',
      'Hazard communication and chemical safety',
      'Process safety management (29 CFR 1910.119)',
      'Construction site safety (29 CFR 1926)',
      'Training records and documented procedures'
    ],
    supports: [
      {
        title: 'Injury recording and OSHA 300 log',
        text: 'Record first aid, medical treatment, restricted duty, and recordable injuries with case management and OSHA 300 log generation.',
        to: '/incident-reporting-software'
      },
      {
        title: 'OSHA-aligned documents',
        text: 'Generate SOPs and JHAs with OSHA references filled in, then route them through approval.',
        to: '/ai-hse-document-generator'
      },
      {
        title: 'Training and competency',
        text: 'Track mandatory training, toolbox talks, and refresher cycles with expiry alerts.',
        to: '/workforce-management-software'
      },
      {
        title: 'Deadlines and inspections',
        text: 'Track expiring permits, inspections, and corrective actions so nothing goes overdue.',
        to: '/compliance-management-software'
      }
    ],
    industries: ['oil-and-gas', 'construction', 'manufacturing']
  },
  {
    slug: 'iso-45001',
    code: 'ISO 45001',
    name: 'ISO 45001',
    title: 'ISO 45001 Software for OH&S Management | SafeTrack Pro',
    description:
      'ISO 45001 software to support your OH&S management system: risk assessment, incident investigation, document control, and performance tracking.',
    h1: 'ISO 45001 Software for OH&S Management Systems',
    about:
      'ISO 45001 is the international standard for occupational health and safety (OH&S) management systems. It provides a framework for reducing workplace risk, improving worker safety, and continually improving OH&S performance, and it replaces OHSAS 18001.',
    keyAreas: [
      'Leadership and worker participation',
      'Hazard identification and risk assessment',
      'Operational controls and emergency preparedness',
      'Incident investigation and corrective action',
      'Performance evaluation and internal audits',
      'Continual improvement'
    ],
    supports: [
      {
        title: 'Risk assessment',
        text: 'Predictive analytics and integrated risk assessments help identify hazards earlier.',
        to: '/ai-risk-assessment-software'
      },
      {
        title: 'Incidents and corrective actions',
        text: 'Report, investigate, and track corrective actions to closure.',
        to: '/incident-reporting-software'
      },
      {
        title: 'Controlled documents',
        text: 'Version control, approvals, and audit trails for procedures and records.',
        to: '/document-control-software'
      },
      {
        title: 'Performance monitoring',
        text: 'Live KPIs, LTI trends, and custom reports to evaluate OH&S performance.',
        to: '/hse-dashboard-software'
      }
    ],
    industries: ['manufacturing', 'construction', 'oil-and-gas']
  },
  {
    slug: 'iso-14001',
    code: 'ISO 14001',
    name: 'ISO 14001',
    title: 'ISO 14001 Software for Environmental Management | SafeTrack',
    description:
      'ISO 14001 software to support your environmental management system with live monitoring, regulatory alerts, document control, and ESG reporting.',
    h1: 'ISO 14001 Software for Environmental Management Systems',
    about:
      'ISO 14001 is the international standard for environmental management systems (EMS). It helps organizations manage environmental responsibilities, meet compliance obligations, reduce environmental impact, and improve performance over time.',
    keyAreas: [
      'Environmental aspects and impacts',
      'Compliance obligations',
      'Operational control',
      'Monitoring and measurement',
      'Internal audit and management review',
      'Continual improvement'
    ],
    supports: [
      {
        title: 'Monitoring and measurement',
        text: 'Track air quality, water quality, emissions, biodiversity, and carbon footprint in real time.',
        to: '/environmental-monitoring-software'
      },
      {
        title: 'Regulatory tracking',
        text: 'Automated regulatory tracking and instant alerts help you stay on top of obligations.',
        to: '/compliance-management-software'
      },
      {
        title: 'Controlled records',
        text: 'Keep procedures and records under version control with full audit trails.',
        to: '/document-control-software'
      },
      {
        title: 'Reporting',
        text: 'Turn environmental data into ESG reports and trend analysis.',
        to: '/hse-analytics-software'
      }
    ],
    industries: ['chemical', 'oil-and-gas', 'mining']
  },
  {
    slug: 'hipaa',
    code: 'HIPAA',
    name: 'HIPAA',
    title: 'HIPAA-Aligned Healthcare Safety Software | SafeTrack Pro',
    description:
      'Healthcare safety software aligned with HIPAA requirements: role-based access, audit trails, clinical incident reporting, and controlled documents.',
    h1: 'HIPAA-Aligned Safety Software for Healthcare',
    about:
      'The Health Insurance Portability and Accountability Act (HIPAA) is a US law that sets standards for protecting sensitive patient health information. Its Privacy Rule and Security Rule apply to covered entities and their business associates. Requirements depend on your organization and how you handle protected health information, so confirm your obligations with your compliance advisor.',
    keyAreas: [
      'Privacy Rule: permitted uses and disclosures of patient information',
      'Security Rule: administrative, physical, and technical safeguards',
      'Breach Notification Rule',
      'Access controls and audit trails',
      'Workforce training'
    ],
    supports: [
      {
        title: 'Access control and audit trails',
        text: 'Role-based access control and complete audit trails across every module.',
        to: '/trust'
      },
      {
        title: 'Clinical incident reporting',
        text: 'Report and track clinical and workplace incidents with managed follow-up.',
        to: '/incident-reporting-software'
      },
      {
        title: 'Workforce training',
        text: 'Track mandatory training and competency, with expiry alerts.',
        to: '/workforce-management-software'
      },
      {
        title: 'Controlled documents',
        text: 'Keep policies and procedures under version control with approvals.',
        to: '/document-control-software'
      }
    ],
    industries: ['healthcare']
  }
];

/* ============================================================
   Lookups and path helpers
   ============================================================ */
/* ---- extra FAQs, capabilities and keywords (2026-12-26) ---- */
// Extra FAQs, capabilities and search keywords for product pages (2026-12-26).
// Merged into SOLUTIONS in marketingPages.js, so both the app and the prerender see them.
// Only add what the product really does today.

const SOLUTION_EXTRAS = {
  'ehs-software': {
    faqs: [
      { q: 'Is SafeTrack Pro an EHS management system?', a: 'Yes. It is an environmental health and safety (EHS) management system in software. Incidents, risk, permits, inspections, CAPA, documents, training, contractors and environmental records share the same people, sites and audit trail. The work follows ISO 45001 and ISO 14001 processes.' },
    ],
    keywords: ['EHS management system', 'EHS management systems', 'environmental health and safety software', 'environmental health and safety management system', 'EHS platform'],
  },
  'ai-risk-assessment-software': {
    faqs: [
      { q: 'What risk management tools are included?', a: 'A risk assessment register on a 5 x 5 matrix, job safety analyses and point-of-work checks before each task. Risk is inside every permit. You also get bow-tie and HAZOP studies, and a risk forecast for each site from your own records.' },
    ],
    keywords: ['software risk assessment', 'risk management tools', 'risk assessment app', 'online risk assessment tool', 'safety risk assessment software'],
  },
  'equipment-maintenance-tracking-software': {
    keywords: ['construction equipment tracking software', 'construction equipment management software', 'plant equipment register'],
  },
  'contractor-management-software': {
    capabilities: ['Contractor self-service portal: a secure link for pre-qualification, workers and documents, reviewed by your team before anything is accepted'],
    faqs: [
      { q: 'Can contractors upload their own documents?', a: 'Yes. Send the contractor a secure link that lasts up to 180 days. They answer the pre-qualification questions, add workers and upload insurance and certificates without an account, and your team accepts or rejects each item.' },
      { q: 'Are contractors reminded before documents expire?', a: 'Yes. The contact gets an e-mail with their portal link when insurance or a certificate is close to expiry, and expired documents cannot be uploaded as current.' },
    ],
    keywords: ['contractor portal', 'contractor document management', 'contractor onboarding software', 'contractor safety management software', 'contractor management platform', 'contractor management app'],
  },
  'chemical-safety-software': {
    faqs: [
      { q: 'Can I track where each chemical is stored?', a: 'Yes. Each record holds its location and quantity, and storage compatibility checks warn when incompatible groups share a store.' },
      { q: 'Can staff read the SDS on a phone?', a: 'Yes. Each chemical gets a QR code that opens its safety data sheet, with translations and read-aloud for workers who need them.' },
      { q: 'How does the store planner decide what goes together?', a: 'It gives each chemical a cabinet type from the hazards in its SDS: flammable, oxidiser, corrosive, toxic, water-reactive and others. It then splits a cabinet when two chemicals in it react according to the EPA compatibility chart. It is a planning guide: your country rules and the supplier SDS come first.' },
      { q: 'What happens when someone scans a container label?', a: 'After signing in they see the chemical, its pictograms and hazards and the stock left, and can record what they used, received, opened or counted. Moving it next to a chemical it can react with is stopped and the reason shown. A container that failed its peroxide test shows Do not use.' },
      { q: 'What is in the responder pack?', a: 'A PDF for the fire service or emergency team. It lists the chemicals in each store with UN numbers and amounts, and special dangers such as water-reactive or peroxide-forming chemicals. It also shows whether each store has an in-date spill kit and eyewash.' },
      { q: 'Does it know the legal storage limits for my country?', a: 'No. You enter the limits that apply to you, from your licence, fire certificate, insurer or local rules, for each store and hazard type. SafeTrack Pro adds up the register against them and warns before a move, delivery or purchase would go over.' },
      { q: 'How is a chemical stocktake done?', a: 'A supervisor starts a count for a store. Staff scan each container label with a phone and enter the amount. When the count is closed, the register amounts are updated and containers found in the wrong store are moved. Containers not found stay on a list until they turn up or are written off.' },
      { q: 'How often should air monitoring be repeated?', a: 'You set the interval for each exposure group. SafeTrack Pro suggests one from the latest result, following the informative annex of EN 689:2018. When a result is over the limit, it brings the next sample forward to three months.' },
    ],
    keywords: ['chemical stocktake', 'chemical inventory audit', 'chemical storage quantity limits', 'chemical substitution', 'air monitoring schedule', 'SDS update request', 'chemical reorder', 'chemical container tracking', 'chemical barcode inventory', 'chemical QR code inventory', 'chemical storage segregation', 'chemical storage plan', 'chemical cabinet segregation'],
  },
  'safety-inspection-software': {
    faqs: [
      { q: 'What happens when an item fails?', a: 'A failed item becomes a corrective action with an owner and a due date. A critical failure on equipment takes it out of service and alerts supervisors.' },
      { q: 'Can inspections run on a schedule?', a: 'Yes. Schedules create inspections on time, send reminders and list anything overdue.' },
    ],
  },
  'toolbox-talk-generator': {
    faqs: [
      { q: 'Is there a record that the talk was given?', a: 'Yes. Each talk is signed off when it is delivered and kept in the talk history, so you can show which talks were given and when.' },
      { q: 'Can I choose my own topic?', a: 'Yes. Type any topic in the custom box and the talk is written for it, with key points, questions and a short quiz.' },
    ],
    keywords: ['toolbox talk generator', 'daily toolbox talk', 'toolbox talk topics', 'safety talk app', 'toolbox meeting app', 'AI toolbox talk'],
  },
  'compliance-management-software': {
    faqs: [
      { q: 'Does it keep a legal register?', a: 'Yes. The legal register lists your obligations with owners and review dates, and environmental obligations link into the ISO 14001 system.' },
      { q: 'What gets an expiry alert?', a: 'Permits, licences, inspections, corrective actions, training and certificates, contractor insurance and equipment certificates.' },
    ],
    keywords: ['HSE compliance management software', 'compliance management software', 'legal register software', 'regulatory compliance tracking', 'EHS compliance software', 'compliance tracking software'],
  },
  'hse-dashboard-software': {
    faqs: [
      { q: 'Where does the data come from?', a: 'From the records your team keeps in the platform: incidents, inspections, corrective actions, permits, training and hours worked.' },
      { q: 'Is there a site view for today?', a: 'Yes. The Today on site board shows open permits, who is signed in, overdue checks and equipment that must not be used.' },
    ],
    keywords: ['HSE dashboard', 'safety dashboard software', 'EHS dashboard', 'safety KPI dashboard', 'HSE KPI dashboard', 'real time safety dashboard'],
  },
  'hse-analytics-software': {
    faqs: [
      { q: 'Does it show leading indicators?', a: 'Yes. Inspections completed, corrective actions closed on time, observations, training coverage and equipment safe to use sit beside the injury rates.' },
      { q: 'Can I export the figures?', a: 'Yes. Reports export to PDF, and the audit pack collects the records behind the numbers.' },
    ],
    keywords: ['HSE analytics software', 'safety analytics', 'EHS reporting software', 'safety reporting software', 'TRIR calculation', 'LTIFR calculation'],
  },
  'lockout-tagout-software': {
    faqs: [
      { q: 'Can each machine have its own procedure?', a: 'Yes. Each procedure lists the energy points, their magnitude and how to verify zero energy, and prints as a placard for the machine.' },
      { q: 'How is release controlled?', a: 'Each point is released with a note, and a permit cannot close while its isolations are still in place.' },
    ],
  },
  'hot-work-permit-software': {
    faqs: [
      { q: 'Can the fire watch be done from a phone?', a: 'Yes. The watcher records the start, works through the final checks and can raise a fire or smoke alarm that alerts supervisors.' },
      { q: 'Does it warn about other trades?', a: 'Yes. Trade clash warnings flag hot work planned near combustible work or materials.' },
    ],
  },
  'osha-300-log-software': {
    faqs: [
      { q: 'How is recordability decided?', a: 'Each case is checked against the OSHA first aid list in 29 CFR 1904.7(b)(5)(ii). Anything beyond first aid is flagged as likely recordable for your review.' },
      { q: 'Are serious injuries reported in time?', a: 'Cases with a reporting deadline show the clock, so you can see how long is left to report a fatality or severe injury to the authority.' },
    ],
  },
  'document-control-software': {
    capabilities: ['PDF editor: edit text, pictures, highlights, stamps, signatures and redaction; find text; watermark, page numbers, header and footer; merge PDFs; every save kept as a version'],
    keywords: ['pdf editor', 'online pdf editor', 'add watermark to pdf', 'add page numbers to pdf', 'merge pdf'],
  },
  'sds-management-software': {
    faqs: [
      { q: 'Can I print secondary container labels?', a: 'Yes. GHS labels print in A4, A5, A6 and small sizes with the pictograms for the chemical.' },
      { q: 'How do I know an SDS is out of date?', a: 'Each SDS has versions and a review date, and the register lists sheets due for review.' },
    ],
  },
  'ai-hse-document-generator': {
    capabilities: [
      'More than 430 templates, each matched to the document you choose',
      'Permits to work with risk assessment, precautions, gas test record, PPE and sign-off for over 60 jobs in aviation, chemical, mining, manufacturing, maritime and education',
      'Common HSE forms: COSHH assessment, manual handling, lone working, fire risk, workstation (DSE), Take 5, first aid needs, lifting plan, heat stress, journey management, MOC, legal register and more',
      'Your company name, contact details and logo on every document, from your company profile or uploaded',
    ],
    faqs: [
      { q: 'Will my company logo appear on the documents?', a: 'Yes. Tick "Auto-fill from my company profile" to use the name, contact details and logo saved in your company profile, or type the details and upload a logo yourself. They appear on the document and in the PDF.' },
      { q: 'Does every document have real content?', a: 'Yes. Each document type opens its own template with sections, tables and sign-off. Every template is a starting point for guidance: adapt it to your site and have a competent person review it.' },
      { q: 'Does it use my company details?', a: 'Yes. Your company name, logo and details fill the document, so it matches your branding.' },
      { q: 'How many document types are there?', a: 'More than 400 templates grouped by industry, from SOPs and JHAs to permits, plans and reports.' },
    ],
    keywords: ['AI safety document generator', 'SOP generator', 'JHA generator', 'job hazard analysis template', 'safety document templates', 'method statement generator'],
  },
  'workforce-management-software': {
    faqs: [
      { q: 'Can I see who is competent for a task?', a: "Yes. The competence matrix shows each person's training and certificates against what their role needs, with gaps and expiries highlighted." },
      { q: 'Does it know who is on site?', a: 'Yes. Site sign-in by QR code feeds the headcount and the emergency roll call.' },
    ],
    keywords: ['HSE workforce management', 'training matrix software', 'competency management software', 'training records software', 'certification tracking software', 'workforce safety management'],
  },
  'hse-project-management-software': {
    faqs: [
      { q: 'Can I compare projects?', a: 'Yes. The overview brings sites, departments and projects together with their KPIs.' },
      { q: 'Does it include construction site tools?', a: 'Yes. Permits, inspections, the site diary, toolbox talks, contractor approval and equipment tags are all in the same platform.' },
    ],
    keywords: ['HSE project management software', 'HSE management software', 'construction HSE software', 'project safety management', 'HSE management system software', 'EHS project management'],
  },
};

function applySolutionExtras(list) {
  list.forEach((p) => {
    const x = SOLUTION_EXTRAS[p.slug];
    if (!x) return;
    const have = new Set((p.faqs || []).map((f) => f.q));
    p.faqs = [...(p.faqs || []), ...(x.faqs || []).filter((f) => !have.has(f.q))];
    p.capabilities = [...(p.capabilities || []), ...(x.capabilities || []).filter((c) => !(p.capabilities || []).includes(c))];
    const kw = new Set((p.keywords || []).map((k) => k.toLowerCase()));
    p.keywords = [...(p.keywords || []), ...(x.keywords || []).filter((k) => !kw.has(k.toLowerCase()))];
  });
  return list;
}

applySolutionExtras(SOLUTIONS);
export const SOLUTIONS_BY_SLUG = Object.fromEntries(SOLUTIONS.map((p) => [p.slug, p]));
export const INDUSTRIES_BY_SLUG = Object.fromEntries(INDUSTRIES.map((p) => [p.slug, p]));
export const COMPLIANCE_BY_SLUG = Object.fromEntries(COMPLIANCE_PAGES.map((p) => [p.slug, p]));

export const solutionPath = (slug) => `/${slug}`;
export const industryPath = (slug) => `/industries/${slug}`;
export const compliancePath = (slug) => `/compliance/${slug}`;

/** Every path these files create (used by the sitemap script). */
export const ALL_MARKETING_PATHS = [
  ...SOLUTIONS.map((p) => solutionPath(p.slug)),
  ...INDUSTRIES.map((p) => industryPath(p.slug)),
  ...COMPLIANCE_PAGES.map((p) => compliancePath(p.slug)),
  '/trust',
  '/demo',
  '/products'
];
