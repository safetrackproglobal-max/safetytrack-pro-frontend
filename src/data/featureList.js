// Everything the Features page says. The page (pages/FeaturesPage.js) and the text for search engines (scripts/prerender.mjs) both read this.
// Every line must be a feature that exists. Build it first, then write it here.
export const FEATURES_META = {
  title: 'HSE Software Features | SafeTrack Pro Global',
  description: 'Explore SafeTrack Pro Global features: AI document analysis, incident management, dashboards, compliance tracking, analytics, and integrations for every industry.',
  h1: 'Complete Safety Management Platform',
  lead: 'Enterprise-grade features for every industry. AI-powered, fully customizable, and built for scale.'
};
export const CORE_FEATURES = [
  {name: "AI-Powered Document Analysis", text: "Automated analysis of safety documents with entity recognition and compliance scoring", details: "Upload PDF, DOCX, or images. Our AI extracts entities, assesses risks, and checks regulatory compliance across all industries.", points: ["AI entity extraction", "Real-time compliance scoring", "Multi-language support"],to: "/document-control-software"},
  {name: "Incident Management", text: "Track and manage safety incidents with real-time reporting", details: "Report incidents, track investigations, manage corrective actions, and analyze trends across your organization.", points: ["Real-time incident reporting", "Automated investigation workflows", "Root cause analysis tools", "Corrective action tracking"],to: "/incident-reporting-software"},
  {name: "Real-Time Dashboard", text: "Customizable dashboards with real-time safety metrics", details: "Monitor key safety indicators, incident trends, compliance status, and risk levels at a glance.", points: ["Customizable widgets", "Real-time data updates", "Export capabilities", "Mobile responsive"],to: "/hse-dashboard-software"},
  {name: "Compliance Management", text: "Automated compliance tracking across all regulations", details: "Track requirements aligned with OSHA, ISO, and industry-specific regulations with automated tracking and alerts.", points: ["Regulatory update alerts", "Compliance calendar", "Documentation management", "Audit trails"],to: "/compliance-management-software"},
  {name: "Advanced Analytics", text: "Predictive analytics and trend analysis", details: "Gain actionable insights with predictive modeling, trend analysis, and custom reporting.", points: ["Predictive risk modeling", "Trend analysis", "Custom report builder", "Data visualization"],to: "/hse-analytics-software"},
  {name: "Team Collaboration", text: "Seamless collaboration across departments", details: "Assign tasks, track progress, and ensure accountability across your entire safety team.", points: ["Role-based access", "Task assignment", "Progress tracking", "Real-time notifications"],to: "/workforce-management-software"},
  {name: "Mobile-First Platform", text: "Access safety data from anywhere", details: "Report incidents, conduct audits, and access safety data from any device with our responsive mobile interface.", points: ["Offline mode", "Mobile reporting", "Push notifications", "Cross-platform support"],to: "/safety-inspection-software"},
  {name: "API Integration", text: "Connect with existing systems", details: "Integrate with ERP, CMMS, IoT sensors, and other systems through our comprehensive REST API.", points: ["RESTful API", "Webhook support", "Custom integrations", "Real-time sync"],to: "/enterprise-ehs-software"}
];
export const INDUSTRY_FEATURES = [
  { name: 'Healthcare', slug: 'healthcare', items: [
    {name: "Patient Safety Monitoring", text: "Track patient falls, medication errors, and hospital-acquired conditions", to: "/incident-reporting-software"},
    {name: "Infection Control", text: "Monitor infection rates, hand hygiene compliance, and outbreak management", to: "/industries/healthcare"},
    {name: "Medical Equipment Safety", text: "Track equipment inspections, maintenance, and recalls", to: "/equipment-maintenance-tracking-software"},
    {name: "Staff Safety", text: "Monitor workplace violence, needlestick injuries, and ergonomic risks", to: "/osha-300-log-software"},
    {name: "Biohazard Management", text: "Track sharps disposal, waste management, and exposure incidents", to: "/laboratory-safety-software"},
    {name: "Emergency Preparedness", text: "Plan and track emergency drills, response times, and resource allocation", to: "/emergency-roll-call-app"}
  ] },
  { name: 'Oil and gas', slug: 'oil-and-gas', items: [
    {name: "Process Safety Management", text: "HAZOP studies, PHA tracking, and mechanical integrity", to: "/hazop-pha-software"},
    {name: "Permit to Work", text: "Digital work permits, isolation management, and gas testing", to: "/permit-to-work-software"},
    {name: "Asset Integrity", text: "Corrosion monitoring, inspection tracking, and maintenance scheduling", to: "/industries/oil-and-gas"},
    {name: "Emergency Response", text: "Oil spill response, fire drill management, and evacuation planning", to: "/industries/oil-and-gas"},
    {name: "Contractor Management", text: "Vendor qualification, safety training tracking, and site access control", to: "/contractor-management-software"},
    {name: "Environmental Monitoring", text: "Emissions tracking, water quality, and waste management", to: "/methane-ldar-flaring-software"}
  ] },
  { name: 'Construction', slug: 'construction', items: [
    {name: "Site Safety Inspections", text: "Daily safety checks, hazard identification, and risk assessments", to: "/safety-inspection-software"},
    {name: "Fall Protection", text: "Harness inspections, guardrail checks, and safety net monitoring", to: "/industries/construction"},
    {name: "Equipment Safety", text: "Crane inspections, heavy equipment checks, and operator certifications", to: "/lifting-equipment-inspection-software"},
    {name: "Toolbox Talks", text: "Daily safety meetings, topic libraries, and attendance tracking", to: "/toolbox-talk-generator"},
    {name: "Subcontractor Management", text: "Safety pre-qualification, training verification, and performance monitoring", to: "/contractor-management-software"},
    {name: "Site Access Control", text: "Badge management, visitor tracking, and induction training", to: "/visitor-sign-in-app"}
  ] },
  { name: 'Manufacturing', slug: 'manufacturing', items: [
    {name: "Machine Safety", text: "Guard inspections, LOTO procedures, and safety device checks", to: "/machine-guarding-software"},
    {name: "Industrial Hygiene", text: "Air quality monitoring, noise exposure, and chemical tracking", to: "/hearing-conservation-software"},
    {name: "Ergonomics", text: "Workstation assessments, lifting safety, and repetitive motion analysis", to: "/industries/manufacturing"},
    {name: "Quality & Safety Integration", text: "ISO compliance, quality incident tracking, and CAPA management", to: "/capa-software"},
    {name: "Fleet Safety", text: "Vehicle inspections, driver training, and accident tracking", to: "/forklift-safety-software"},
    {name: "PPE Management", text: "Inventory tracking, expiration monitoring, and distribution logs", to: "/industries/manufacturing"}
  ] },
  { name: 'Maritime', slug: 'maritime', items: [
    {name: "Vessel Safety Management", text: "ISM code compliance, vessel inspections, and crew safety", to: "/industries/maritime"},
    {name: "Navigation Safety", text: "Chart updates, equipment checks, and passage planning", to: "/industries/maritime"},
    {name: "Crew Training", text: "STCW compliance, drill management, and certification tracking", to: "/training-matrix-software"},
    {name: "Cargo Safety", text: "Loading plans, stability calculations, and hazardous cargo management", to: "/industries/maritime"},
    {name: "Port State Control", text: "Inspection preparation, deficiency tracking, and corrective actions", to: "/industries/maritime"},
    {name: "Environmental Compliance", text: "Ballast water management, emissions monitoring, and waste disposal", to: "/environmental-monitoring-software"}
  ] },
  { name: 'Aviation', slug: 'aviation', items: [
    {name: "Flight Safety", text: "Incident reporting, risk assessment, and safety management systems", to: "/aviation-safety-management-system"},
    {name: "Ground Operations", text: "Ramp safety, vehicle operations, and ground handling inspections", to: "/aviation-safety-management-system"},
    {name: "Maintenance Safety", text: "Aircraft inspections, tool control, and maintenance error prevention", to: "/industries/aviation"},
    {name: "Regulatory Compliance", text: "FAA/EASA compliance, audit management, and documentation control", to: "/aviation-safety-management-system"},
    {name: "Training Management", text: "Pilot records, simulator training, and currency tracking", to: "/training-matrix-software"},
    {name: "Emergency Response", text: "Emergency procedures, evacuation drills, and crisis management", to: "/emergency-roll-call-app"}
  ] }
];
export const MORE_FEATURES = [
  {name: "Audit Management", text: "Schedule, conduct, and track safety audits with mobile capabilities", to: "/safety-inspection-software"},
  {name: "Training Management", text: "Track certifications, manage training programs, and ensure competency", to: "/training-matrix-software"},
  {name: "Real-time Alerts", text: "Instant notifications for incidents, compliance deadlines, and risk changes", to: "/weather-safety-alerts"},
  {name: "Document Control", text: "Version control, approval workflows, and secure document storage", to: "/document-control-software"},
  {name: "Automated Reporting", text: "Schedule and generate custom reports for stakeholders and regulators", to: "/hse-analytics-software"},
  {name: "Bulk Data Import", text: "Import historical data, assets, and records from existing systems", to: "/enterprise-ehs-software"},
  {name: "Real-time Monitoring", text: "IoT sensor integration for environmental and equipment monitoring", to: "/air-water-quality-monitoring-software"},
  {name: "Custom Workflows", text: "Design custom approval workflows and business processes", to: "/document-control-software"},
  {name: "Risk Assessment", text: "Conduct risk assessments with built-in risk matrices and scoring", to: "/ai-risk-assessment-software"},
  {name: "Data Visualization", text: "Interactive charts, graphs, and heat maps for safety data", to: "/hse-dashboard-software"},
  {name: "Trend Analysis", text: "Identify patterns and predict future incidents with analytics", to: "/hse-analytics-software"},
  {name: "Dashboard Widgets", text: "Customizable widgets for personalized safety dashboards", to: "/hse-dashboard-software"}
];
export const INTEGRATIONS = [
  {name: "ERP Systems", text: "SAP, Oracle, Microsoft Dynamics", how: "Read people and suppliers from your system on a schedule."},
  {name: "Document Systems", text: "SharePoint, OneDrive, Google Drive, Dropbox, e-signature", how: "Files come in, approved documents go out, signed copies come back."},
  {name: "CMMS", text: "Maintenance connection, asset tracking", how: "Send work orders and read back their state."},
  {name: "IoT Sensors", text: "Environmental monitoring, equipment sensors", how: "Each device sends readings with its own key."},
  {name: "HR Systems", text: "Employee records, training data sync", how: "Keep people and training up to date. People who left are switched off."},
  {name: "Access Control", text: "Badge systems, visitor management", how: "Badge entries count in the site sign-in and the roll call."},
  {name: "Communication Tools", text: "Slack, Teams, email integration", how: "Choose which notices go to which channel. Google Chat works too."}
];
export const INTEGRATIONS_NOTE = 'Chat channels are in every company plan. The other connections are part of the Enterprise plan. Settings for SAP, Oracle and Microsoft use the field names they publish; your administrator checks them on a sample first. These companies do not sponsor or approve SafeTrack.';
