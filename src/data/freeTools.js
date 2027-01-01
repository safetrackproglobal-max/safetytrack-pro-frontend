// Free public safety tools: page text, keywords, sources and FAQs. Pure JS (no imports): used by the React pages,
// scripts/prerender.mjs and scripts/generate-sitemap.mjs.
export const TOOLS_PATH = '/free-safety-tools';

export const TOOLS_HUB = {
  title: 'Free Safety Calculators & HSE Tools (No Sign-up) | SafeTrack Pro',
  description: 'Free online safety tools: risk matrix, noise dose, confined space gas test, NIOSH lifting equation, injury rate (TRIR, LTIFR), chemical compatibility and Seveso / OSHA PSM threshold checker. No account needed.',
  h1: 'Free safety tools',
  lead: 'Calculators safety professionals use every week. Free, no account, nothing you type is kept. Each one shows the formula and the source so you can check it.',
  keywords: ['free safety calculators', 'HSE tools', 'safety calculator online', 'risk matrix calculator', 'noise dose calculator', 'TRIR calculator', 'LTIFR calculator',
    'NIOSH lifting equation calculator', 'chemical compatibility checker', 'confined space gas test', 'Seveso threshold calculator', 'OSHA PSM threshold', 'dilution calculator C1V1'],
};

export const FREE_TOOLS = [
  {
    slug: 'risk-matrix',
    name: 'Risk matrix calculator',
    short: 'Score a task on a 5 x 5 likelihood and severity matrix and see what action it needs.',
    title: 'Free 5x5 Risk Matrix Calculator | SafeTrack Pro',
    description: 'Free 5x5 risk matrix calculator: choose likelihood and severity, get the risk score, the risk level and the action it needs. Use it for risk assessments and JSAs.',
    h1: 'Risk matrix calculator (5 x 5)',
    keywords: ['risk matrix calculator', '5x5 risk matrix', 'risk assessment matrix', 'likelihood severity matrix', 'risk score calculator', 'JSA risk rating'],
    how: 'Risk = likelihood x severity, each scored 1 to 5. 1-4 low, 5-9 medium, 10-14 high, 15-25 critical. Use your own company matrix if it differs.',
    sources: [],
    faqs: [
      { q: 'What is a 5x5 risk matrix?', a: 'A grid that scores how likely a harm is (1 rare to 5 almost certain) and how severe it would be (1 minor to 5 fatal). The two numbers multiplied give the risk score.' },
      { q: 'Does the score replace a risk assessment?', a: 'No. The score helps you rank risks. The controls you choose, and checking they are in place, are what reduce the risk.' },
    ],
  },
  {
    slug: 'noise-dose-calculator',
    name: 'Noise dose calculator',
    short: 'Daily noise dose and 8-hour TWA from measured levels, with OSHA and NIOSH criteria.',
    title: 'Free Noise Dose & TWA Calculator (OSHA and NIOSH) | SafeTrack Pro',
    description: 'Free noise dose calculator: enter measured dBA levels and hours. Get the OSHA dose (90 dBA, 5 dB exchange), the 8-hour TWA, the action level check and the NIOSH dose (85 dBA, 3 dB).',
    h1: 'Noise dose and TWA calculator',
    keywords: ['noise dose calculator', 'noise TWA calculator', 'OSHA noise exposure', 'NIOSH noise REL', '8 hour TWA dBA', 'hearing conservation action level', 'occupational noise calculator'],
    how: 'Dose = sum of hours at each level / allowed hours at that level, where allowed hours = 8 / 2^((level - criterion) / exchange rate). OSHA: criterion 90 dBA, exchange 5 dB, action level 50 % dose (85 dBA TWA). NIOSH: 85 dBA, 3 dB.',
    sources: [['OSHA 29 CFR 1910.95 Occupational noise exposure', 'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.95'],
      ['NIOSH Criteria for a Recommended Standard: Occupational Noise Exposure (98-126)', 'https://www.cdc.gov/niosh/docs/98-126/']],
    faqs: [
      { q: 'What is the OSHA action level for noise?', a: 'An 8-hour TWA of 85 dBA, which is a 50 % dose. At or above it, OSHA requires a hearing conservation programme.' },
      { q: 'Why is the NIOSH dose higher?', a: 'NIOSH uses an 85 dBA limit and a 3 dB exchange rate (every 3 dB halves the allowed time), which is stricter than OSHA\'s 90 dBA and 5 dB.' },
    ],
  },
  {
    slug: 'confined-space-gas-test',
    name: 'Confined space gas test check',
    short: 'Check oxygen, flammable gas, H2S and CO readings against entry limits.',
    title: 'Free Confined Space Gas Test Checker (O2, LEL, H2S, CO) | SafeTrack Pro',
    description: 'Free confined space gas test check: enter oxygen, % LEL, H2S and CO readings and see if they are within entry limits (OSHA 1910.146 defaults, editable to your permit).',
    h1: 'Confined space gas test check',
    keywords: ['confined space gas test', 'gas test limits', 'oxygen 19.5 23.5', '10% LEL', 'H2S limit', 'CO limit', 'confined space entry atmosphere', '4 gas monitor readings'],
    how: 'Defaults: oxygen 19.5 to 23.5 % and flammable gas below 10 % of the LEL (OSHA 1910.146 hazardous atmosphere definition). H2S is 5 ppm (ACGIH short-term value) and CO is 25 ppm (ACGIH 8-hour value). Change them to the limits on your permit.',
    sources: [['OSHA 29 CFR 1910.146 Permit-required confined spaces', 'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.146']],
    faqs: [
      { q: 'What oxygen level is safe for confined space entry?', a: 'OSHA 1910.146 treats an atmosphere below 19.5 % or above 23.5 % oxygen as hazardous. Normal air is about 20.9 %.' },
      { q: 'Is one good reading enough?', a: 'No. Test before entry at different levels of the space, keep monitoring while people are inside and re-test after any break.' },
    ],
  },
  {
    slug: 'niosh-lifting-calculator',
    name: 'NIOSH lifting equation calculator',
    short: 'Recommended weight limit and lifting index for a two-handed lift, with what to change first.',
    title: 'Free NIOSH Lifting Equation Calculator (RWL & Lifting Index) | SafeTrack Pro',
    description: 'Free NIOSH lifting equation calculator: recommended weight limit (RWL), lifting index and the multipliers that drive the risk, with practical fixes for manual handling.',
    h1: 'NIOSH lifting equation calculator',
    keywords: ['NIOSH lifting equation calculator', 'recommended weight limit', 'lifting index calculator', 'manual handling assessment', 'RWL calculator', 'ergonomics lifting'],
    how: 'RWL = 23 kg x HM x VM x DM x AM x FM x CM; lifting index = load / RWL. Above 1 the risk rises; above 3 most workers are at risk. For two-handed lifts in front of the body only.',
    sources: [['NIOSH 94-110 Applications Manual for the Revised NIOSH Lifting Equation (2021 revision)', 'https://stacks.cdc.gov/view/cdc/110725']],
    faqs: [
      { q: 'What lifting index is acceptable?', a: 'At or below 1.0 the lift is acceptable for nearly all healthy workers. Above 1.0 the task should be redesigned; above 3.0 it is high risk for most workers.' },
      { q: 'What is not covered?', a: 'One-handed lifts, lifts while seated or kneeling, very fast lifts, and pushing or pulling.' },
    ],
  },
  {
    slug: 'incident-rate-calculator',
    name: 'Injury rate calculator (TRIR, DART, LTIFR)',
    short: 'TRIR, DART rate, LTIFR and severity rate from cases and hours worked.',
    title: 'Free TRIR, DART & LTIFR Calculator | SafeTrack Pro',
    description: 'Free injury rate calculator: total recordable incident rate (TRIR), DART rate and severity rate per 200,000 hours (OSHA basis) and LTIFR per 1,000,000 hours.',
    h1: 'Injury rate calculator: TRIR, DART and LTIFR',
    keywords: ['TRIR calculator', 'total recordable incident rate', 'DART rate calculator', 'LTIFR calculator', 'lost time injury frequency rate', 'incident rate formula', 'safety KPI calculator', 'severity rate'],
    how: 'Rate per 200,000 hours = cases x 200,000 / hours worked (200,000 = 100 full-time workers x 40 hours x 50 weeks, the OSHA and BLS basis). LTIFR is usually given per 1,000,000 hours; some companies use 200,000: the basis is always shown.',
    sources: [['BLS: How to compute your firm incidence rate', 'https://www.bls.gov/iif/overview/compute-nonfatal-incidence-rates.htm']],
    faqs: [
      { q: 'What is the TRIR formula?', a: 'TRIR = number of OSHA recordable cases x 200,000 / total hours worked by all employees in the period.' },
      { q: 'What is the difference between TRIR and LTIFR?', a: 'TRIR counts all recordable cases per 200,000 hours. LTIFR counts only lost-time injuries, usually per 1,000,000 hours.' },
    ],
  },
  {
    slug: 'chemical-compatibility-checker',
    name: 'Chemical compatibility checker',
    short: 'Can these chemicals be stored together? Look them up by name and check the EPA chart.',
    title: 'Free Chemical Compatibility Checker (EPA Chart) | SafeTrack Pro',
    description: 'Free chemical storage compatibility checker: look up chemicals by name or CAS, get their reactivity groups and see which pairs react (heat, fire, toxic gas) using the EPA compatibility chart.',
    h1: 'Chemical compatibility checker',
    keywords: ['chemical compatibility checker', 'chemical compatibility chart', 'chemical storage compatibility', 'incompatible chemicals', 'EPA compatibility chart', 'chemical segregation', 'can these chemicals be stored together'],
    how: 'Each chemical is placed in one or more EPA reactivity groups. Every pair of groups is checked against the EPA chart for heat, fire, toxic or flammable gas, explosion and more. A blank does not prove a mixture is safe.',
    privacy: 'Chemical names you look up are sent to PubChem (US National Library of Medicine) to find them; nothing else is sent or kept.',
    sources: [['EPA-600/2-80-076 A Method for Determining the Compatibility of Hazardous Wastes', 'https://nepis.epa.gov/'], ['PubChem (chemical lookup)', 'https://pubchem.ncbi.nlm.nih.gov/']],
    faqs: [
      { q: 'Where do the reactivity groups come from?', a: 'From the chemical\'s structure and hazard data in PubChem. Check the suggested group: you can change it by hand.' },
      { q: 'Is a "no reaction listed" result safe?', a: 'Not necessarily. The chart covers groups, not every chemical. Always read the reactivity section (section 10) of each supplier safety data sheet.' },
    ],
  },
  {
    slug: 'seveso-psm-threshold-checker',
    name: 'Seveso III & OSHA PSM threshold checker',
    short: 'Is your site a Seveso lower or upper tier establishment, or over an OSHA PSM threshold?',
    title: 'Free Seveso III & OSHA PSM Threshold Calculator | SafeTrack Pro',
    description: 'Free major-hazard threshold checker: add Seveso III categories or named substances with their tonnes. Get the lower / upper tier result with the note 4 aggregation, and check OSHA PSM threshold quantities.',
    h1: 'Seveso III and OSHA PSM threshold checker',
    keywords: ['Seveso III threshold calculator', 'Seveso lower tier upper tier', 'COMAH threshold', 'aggregation rule note 4', 'OSHA PSM threshold quantity', 'process safety management applicability', 'major accident hazard'],
    how: 'Seveso III Annex I: a site is lower or upper tier if any single named substance or category reaches its quantity. It also counts if the sum of quantity / threshold for health, physical or environmental hazards reaches 1 (note 4). OSHA PSM: Appendix A threshold quantities, and 10,000 lb of flammable liquid or gas in one location.',
    sources: [['Seveso III Directive 2012/18/EU, Annex I', 'https://eur-lex.europa.eu/eli/dir/2012/18/oj'], ['OSHA 29 CFR 1910.119 Appendix A', 'https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.119AppA']],
    faqs: [
      { q: 'What is the Seveso aggregation rule?', a: 'Note 4 of Annex I: add, for each hazard group, quantity present / threshold for every substance. If the total reaches 1, the site is in that tier even if no single substance does.' },
      { q: 'Is this a legal determination?', a: 'No. It is a screening tool. Your competent authority decides, and both rules have details (exemptions, generated substances) to check.' },
    ],
  },
  {
    "slug": "chemical-dilution-calculator",
    "name": "Chemical dilution calculator (C1V1 = C2V2)",
    "short": "How much stock do you need? Leave one value empty and it is worked out, with the safe way to mix.",
    "title": "Free Chemical Dilution Calculator (C1V1 = C2V2) | SafeTrack Pro",
    "description": "Free chemical dilution calculator (C1V1 = C2V2). Enter three of stock concentration, stock volume, final concentration and final volume to get the fourth, with the mixing steps and the acid-to-water rule.",
    "h1": "Chemical dilution calculator (C1V1 = C2V2)",
    "keywords": [
      "dilution calculator",
      "C1V1 C2V2 calculator",
      "chemical dilution calculator",
      "how to dilute acid",
      "stock solution dilution",
      "lab dilution calculator",
      "make up a solution"
    ],
    "how": "C1 x V1 = C2 x V2: the amount of chemical stays the same, only the volume changes. Leave exactly one box empty. Use the same concentration unit for C1 and C2 (for example mol/L or %).",
    "sources": [],
    "faqs": [
      {
        "q": "Do I add acid to water or water to acid?",
        "a": "Always add acid to water, slowly, while stirring, and cool if needed. Adding water to concentrated acid can boil and spatter."
      },
      {
        "q": "Can I use percentages?",
        "a": "Yes, if C1 and C2 use the same unit. For % w/w with very different densities, the result is approximate."
      }
    ]
  },
];

export const FREE_TOOLS_BY_SLUG = Object.fromEntries(FREE_TOOLS.map((t) => [t.slug, t]));
