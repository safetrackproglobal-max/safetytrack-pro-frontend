// Content of the public pages /info/documentation, /info/guides, /info/blog and /info/api-docs.
// Plain data: used by src/pages/InfoPage.js and by scripts/prerender.mjs. Only link to pages that exist.
export const API_BASE_URL = 'https://safetrackproglobal-backend-production.up.railway.app/api';
export const OPENAPI_URL = `${API_BASE_URL}/public/openapi.json`;
const help = (id) => `/help-center?topic=${id}`;

// [group, intro, [[name, path, what it explains]]]
export const DOC_LINKS = [
  ['Getting started for new teams', 'The first steps, in order.', [
    ['Create a free account', help('create-personal-account'), 'Start alone, without a card.'],
    ['Register your company', help('create-company-account'), 'Needed for tools that work with sites, people and permits.'],
    ['Add your employees', help('add-people'), 'Invite people and give each one a role.'],
    ['Plans, prices and savings', help('plans-prices'), 'What each plan adds.'],
    ['Report an incident or near miss', help('report-incident'), 'A good first record to try.'],
  ]],
  ['Module by module', 'How to set up and use each tool.', [
    ['Permits, oil and gas and process safety', help('permits-oil-gas'), 'Permits with gas tests, isolations and the checks before work starts.'],
    ['Inspections, CAPA and audits', help('inspections-capa'), 'Checklists, actions and the audit pack.'],
    ['HSE project planner', help('project-planner'), 'A plan from the scope of work, documents and daily progress.'],
    ['Watch the sites of a project', help('project-sites'), 'Early warnings for wind, heat, rain, flood and fire.'],
    ['Chemicals and safety data sheets', help('chem-overview'), 'The register, the store, labels and stocktakes.'],
    ['Plan a crane lift', help('lifting'), 'Lift plans, load checks and the real site.'],
    ['ESG reports and satellite monitoring', help('esg-satellite'), 'Figures, reports and ground movement.'],
    ['AI cameras', '/ai-camera-monitoring/how-it-works', 'What the camera can see and what it cannot.'],
    ['Workplace Voice', '/anonymous-safety-reporting/how-it-works', 'How workers report without an account.'],
  ]],
  ['Laws and standards', 'What each framework page covers. Using the tools does not certify an organisation.', [
    ['OSHA', '/compliance/osha', 'Records, programs and checklists for US workplaces.'],
    ['ISO 45001', '/compliance/iso-45001', 'Occupational health and safety management.'],
    ['ISO 14001', '/compliance/iso-14001', 'Environmental management.'],
    ['HIPAA', '/compliance/hipaa', 'Health information in the United States.'],
    ['Mining (MSHA)', '/industries/mining', 'Critical controls, ground and fatigue.'],
    ['Chemicals (REACH, GHS)', '/industries/chemical', 'Registers, labels and data sheets.'],
    ['Which documents does ISO ask for?', help('compliance-frameworks'), 'See what you have and what is missing.'],
  ]],
  ['Administrators, security and connections', 'For IT teams and company administrators.', [
    ['Company single sign-on', help('it-sso'), 'SAML 2.0 and OpenID Connect.'],
    ['Add and remove people automatically', help('it-scim'), 'SCIM 2.0 from your directory.'],
    ['Connect document systems', help('doc-links'), 'SharePoint, cloud drives, mail, e-signature, CRM and dashboards.'],
    ['Connect chat, HR, ERP and maintenance', help('it-connections'), 'Slack, Teams, staff lists, work orders and badge readers.'],
    ['API keys', help('it-api-keys'), 'Read and write your own data.'],
    ['Webhooks', help('it-webhooks'), 'A signed message when something changes.'],
    ['Audit trail', help('it-audit'), 'Find who changed what.'],
    ['Trust centre', '/trust', 'How we protect data, and what we do not claim.'],
  ]],
];

export const GUIDE_LINKS = [
  ['Construction', 'Work at height, scaffolds and digging.', [
    ['Scaffold inspection', '/scaffold-inspection-software', 'Tags, checks and who may use the scaffold.'],
    ['Excavation safety', '/excavation-safety-software', 'Soil, support, and the daily check.'],
    ['Dropped objects', '/dropped-objects-software', 'Tools at height and drop zones.'],
    ['Method statements (SWMS)', '/swms-software', 'High-risk work, fall protection included.'],
    ['Lift planning guide', '/lift-planning-software/how-it-works', 'From the load to the lift day.'],
  ]],
  ['Oil and gas', 'Process safety and permits.', [
    ['HAZOP studies', '/hazop-pha-software', 'Nodes, deviations, causes and actions.'],
    ['Permit to work', '/permit-to-work-software', 'From request to hand-back.'],
    ['Gas testing and H2S', '/gas-testing-software', 'When to test, who tests and how to record it.'],
    ['Isolations', '/isolation-management-software', 'Proving dead before work.'],
    ['Bow-tie analysis', '/bow-tie-software', 'Barriers before and after the event.'],
  ]],
  ['Manufacturing', 'Machines and stored energy.', [
    ['Lockout and tagout', '/lockout-tagout-software', 'Steps for each machine.'],
    ['Machine guarding', '/machine-guarding-software', 'Find and close open danger points.'],
    ['Forklift safety', '/forklift-safety-software', 'Zones, checks and drivers.'],
    ['Hearing conservation', '/hearing-conservation-software', 'Noise, exposure and protection.'],
  ]],
  ['Healthcare', 'Patients, staff and the laboratory.', [
    ['Healthcare safety', '/industries/healthcare', 'Infection control, patient handling and sharps.'],
    ['Laboratory safety', '/laboratory-safety-software', 'Agents, exposures and waste.'],
    ['Infection registers', help('registers'), 'Hand hygiene, infections and outbreaks.'],
  ]],
  ['Mining', 'Ventilation, blasting and ground.', [
    ['Mining safety', '/industries/mining', 'The main hazards and their controls, ventilation included.'],
    ['Critical controls', '/mining-critical-controls', 'Check the controls that stop a fatality, blasting included.'],
    ['Ground control', '/ground-tarp-software', 'Triggers and actions when the ground moves.'],
    ['Fit for shift', '/fit-for-shift-assessment', 'Fatigue before the shift starts.'],
  ]],
  ['Ready to use today', 'Free, without an account.', [
    ['Free safety documents', '/free-safety-documents', 'Checklists, permits and forms to fill in and download.'],
    ['Free safety tools', '/free-safety-tools', 'Small calculators for daily questions.'],
    ['CSP practice exam guide', '/csp-practice-exam/exam-guide', 'How the practice test works.'],
  ]],
];

// General information written by us; each fact can be checked at the source below it.
export const ARTICLES = [
  {
    id: 'reporting-deadlines', topic: 'Rules across regions', date: '2027-01-01', title: 'How fast must you report a serious injury? US, UK and EU compared',
    text: [
      'A company that works in several countries often uses one reporting rule for all sites. That is risky, because the deadlines are different.',
      'United States: OSHA must be told of a work-related death within 8 hours. An in-patient hospital stay, an amputation or the loss of an eye must be reported within 24 hours.',
      'Great Britain: RIDDOR asks for a report without delay for a death or a specified injury. An injury that keeps a worker from normal work for more than seven days must be reported within 15 days of the accident.',
      'European Union: the Framework Directive asks employers to keep a list of accidents that cause more than three working days of absence. How and when to report is set by each country.',
      'What to do: write the strictest deadline that applies to each site on the site notice board, with the number to call. Then practise it once. Many late reports happen because nobody knew who should call at night.',
    ],
    sources: [['OSHA: report a fatality or severe injury', 'https://www.osha.gov/report'], ['HSE: RIDDOR', 'https://www.hse.gov.uk/riddor/'], ['EU Directive 89/391/EEC', 'https://eur-lex.europa.eu/eli/dir/1989/391/oj']],
    more: [['Incident reporting software', '/incident-reporting-software'], ['OSHA 300 log', '/osha-300-log-software']],
  },
  {
    id: 'confined-space-rescuers', topic: 'Lessons from the field', date: '2027-01-01', title: 'Why the rescuer dies too: one lesson from confined spaces',
    text: [
      'A worker falls down in a tank. A colleague climbs in to help and falls down as well. Accident investigators have described this pattern for decades.',
      'The US research institute NIOSH looked at confined space deaths in the 1980s. It found that more than 60 percent of the people who died were would-be rescuers.',
      'The reason is simple. The air that stopped the first person is still there, and it often has no smell. Good intentions do not change the air.',
      'Before anyone enters: test the air from outside, at the top, the middle and the bottom. Keep testing during the work. Put a trained attendant at the opening who never goes in.',
      'Plan the rescue before the entry, with equipment that lifts a person out from outside. "We will call the fire service" is not a rescue plan unless you have agreed it with them.',
    ],
    sources: [['NIOSH 86-110: Preventing occupational fatalities in confined spaces', 'https://www.cdc.gov/niosh/docs/86-110/'], ['OSHA: confined spaces', 'https://www.osha.gov/confined-spaces']],
    more: [['Gas testing', '/gas-testing-software'], ['Enclosed space entry', '/enclosed-space-entry-software']],
  },
  {
    id: 'ai-in-hse', topic: 'AI and automation', date: '2027-01-01', title: 'What AI can do for a safety team, and what it should never do',
    text: [
      'AI is good at work that is slow and repeated. It can write a first draft of a method statement, read a long scope of work, or look through hours of video for missing helmets.',
      'AI is weak where the facts are not in front of it. It does not know that the ground on your site is soft, or that the crane came late. It can also write a wrong number in a very confident sentence.',
      'A safe rule: AI may suggest, a competent person decides. Nobody should start, stop or approve dangerous work only because a program said so.',
      'Ask three questions before you use an AI tool. What data does it see, and where does that data go? Who checks the answer? What happens when it is wrong?',
      'Measure it as well. Take 50 results, check them by hand, and count the misses and the false alarms. Then decide where the tool helps you.',
    ],
    sources: [['NIST AI Risk Management Framework', 'https://www.nist.gov/itl/ai-risk-management-framework']],
    more: [['How we use AI', '/ai-transparency'], ['AI camera guide', '/ai-camera-monitoring/how-it-works']],
  },
  {
    id: 'audit-ready', topic: 'Compliance and good practice', date: '2027-01-01', title: 'Ready for an ISO 45001 audit: five things to look at first',
    text: [
      'An auditor does not only read documents. The auditor follows one event and looks at whether your system really worked. These five points are a good start.',
      'Workers take part (clause 5.4). Can you show that workers, not only managers, helped to find hazards and choose controls?',
      'Changes are controlled (clause 8.1.3). Take one real change, such as a new machine. Was the risk looked at before it was used?',
      'The internal audit is real (clause 9.2). An audit that finds nothing for three years raises questions. Show what you found and what you changed.',
      'Management decides (clause 9.3). The review needs decisions with names and dates, not only slides.',
      'Actions are checked (clause 10.2). Closing an action is not enough. Someone must look later whether it worked, and whether the same problem can happen in another place.',
    ],
    sources: [['ISO 45001:2018', 'https://www.iso.org/standard/63787.html']],
    more: [['CAPA software', '/capa-software'], ['ISO 45001 page', '/compliance/iso-45001']],
  },
];

export const API_FACTS = [
  ['Base address', API_BASE_URL],
  ['Sign-in', 'Send your key in the header "Authorization: Bearer stp_..." or "X-API-Key: stp_...".'],
  ['Get a key', 'A company administrator makes it under Settings, API and webhooks (Enterprise plan). The key is shown once.'],
  ['Access', 'Each key has its own access for every area: none, read, read and write, or full.'],
  ['Limit', '600 requests a minute for each key. Above that the answer is 429, with the seconds to wait in Retry-After.'],
  ['Long lists', 'Documents come in parts. Use limit and offset, and read "has_more" in the answer. The OpenAPI file names the filters of each address.'],
  ['Answers', 'JSON. 401 means the key is wrong, expired or revoked. 403 means the key has no access to that area.'],
  ['Not open to keys', 'Company settings, people, billing, sign-in and hospital patient data.'],
];

// shown when the live list cannot be loaded, and in the page for search engines; same list as API_DOC in the backend
export const API_ROUTES = [
  ['GET', '/incidents', 'List incidents'], ['GET', '/incidents/{id}', 'One incident'], ['GET', '/capa', 'List corrective actions'], ['GET', '/documents', 'List documents'],
  ['GET', '/work-permits', 'List permits to work'], ['GET', '/inspections', 'List inspections'], ['GET', '/equipment', 'List equipment'], ['GET', '/risk-assessments/', 'List risk assessments'],
  ['GET', '/chem/items', 'The chemical register'],
];

export const API_SAMPLES = {
  cURL: `curl "${API_BASE_URL}/documents?limit=20&offset=0" \\
  -H "Authorization: Bearer $SAFETRACK_KEY"`,
  Python: `# pip install requests
import os
import time
import requests


class SafeTrack:
    def __init__(self, key, base="${API_BASE_URL}"):
        self.base = base
        self.http = requests.Session()
        self.http.headers["Authorization"] = f"Bearer {key}"

    def get(self, path, **query):
        while True:
            r = self.http.get(self.base + path, params=query, timeout=30)
            if r.status_code != 429:
                r.raise_for_status()
                return r.json()
            time.sleep(int(r.headers.get("Retry-After", 5)))


api = SafeTrack(os.environ["SAFETRACK_KEY"])
print(api.get("/documents", limit=20, offset=0))`,
  'Node.js': `// Node 18 or newer, save as safetrack.mjs
const BASE = '${API_BASE_URL}';

export async function get(path, query = {}) {
  const url = BASE + path + '?' + new URLSearchParams(query);
  const headers = { Authorization: 'Bearer ' + process.env.SAFETRACK_KEY };
  for (;;) {
    const r = await fetch(url, { headers });
    if (r.status !== 429) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }
    const wait = Number(r.headers.get('Retry-After') || 5);
    await new Promise((done) => setTimeout(done, wait * 1000));
  }
}

console.log(await get('/documents', { limit: 20, offset: 0 }));`,
  'Check a webhook (Python)': `import hashlib
import hmac
import time


def is_from_safetrack(secret, headers, body: bytes):
    stamp = headers["X-SafeTrack-Timestamp"]
    if abs(time.time() - int(stamp)) > 300:      # older than 5 minutes: refuse
        return False
    text = stamp.encode() + b"." + body
    good = "v1=" + hmac.new(secret.encode(), text, hashlib.sha256).hexdigest()
    return hmac.compare_digest(good, headers["X-SafeTrack-Signature"])`,
};

export const API_WEBHOOKS = [
  'A company administrator adds an https address under Settings, API and webhooks, and chooses the events.',
  'Events follow the areas: for example "incidents.*", "documents.*", "permits.*", or "*" for everything.',
  'The message says who did what, in which area and on which item. Read the record itself with your key.',
  'Each message is signed in the header X-SafeTrack-Signature. Check it before you trust the message.',
  'A delivery that fails is tried again after 1 minute, 5 minutes, 30 minutes, 2 hours and 6 hours.',
];

export const API_FEED = 'Dashboards: Document control, Integrations gives your company a private reporting address. Power BI, Tableau and Excel can read documents, incidents, permits and actions from it. Keep the address secret: whoever has it can read the figures.';
