// Extra text for the free tool pages (more words for search engines and readers) and the "advanced version" short view:
// what the same tool does inside an account. Pure JS (no imports): used by FreeToolsPage and scripts/prerender.mjs.
// Rules: every advanced feature listed here must exist in the app today; worked examples use the real formulas
// (numbers checked with src/tools/safetyCalcs.js). company: true = the in-app tool needs a company account.

export const HUB_EXTRA = {
  intro: [
    'These tools answer the questions that come up on site every week. Is this task high risk? How loud is too loud? Is the air in this tank safe to enter? How heavy is too heavy to lift by hand? What is our injury rate? Can these two chemicals sit on the same shelf? Does our site fall under major-hazard law? How much stock do I need for this dilution?',
    'Each tool works in your browser with no account. You see the formula, the limits it uses and the source document, so a competent person can check the answer. Nothing you type is kept.',
  ],
  freeVsAccount: [
    ['Free here, no account', 'Work out one answer at a time. See the formula and the source. Put the tool on your own website.'],
    ['In your account', 'Keep the results as records, link them to people, permits and tasks, follow up actions, see trends and print reports for audits.'],
  ],
};

export const TOOL_EXTRA = {
  'risk-matrix': {
    intro: 'A risk matrix turns two simple questions, how likely is it and how bad could it be, into one score that everyone on the team reads the same way. Use it when you write a risk assessment, a job safety analysis (JSA) or a method statement, and when you decide which hazards to fix first.',
    when: ['Before a new task, or a task done in a new way', 'When a near miss shows a hazard you had not scored', 'To rank a list of hazards so the worst gets fixed first', 'To agree a score in a toolbox talk or permit meeting'],
    read: ['Low (1-4): keep the controls you have and check they stay in place.', 'Medium (5-9): reduce the risk as far as reasonably practicable.', 'High (10-14): reduce the risk before work starts; a senior person approves.', 'Critical (15-25): stop. Do not start until the risk is reduced.'],
    example: 'Working at height on a fragile roof without edge protection: a fall is likely (4) and could be fatal or cause permanent injury (5). 4 x 5 = 20, critical, so the work must not start. With edge protection and crawling boards, a fall becomes unlikely (2) while the severity stays the same. That gives 2 x 5 = 10, which is high, so it still needs senior approval and close supervision.',
    mistakes: ['Lowering the severity because of controls: controls mostly change the likelihood, the harm from a fall stays the same.', 'Scoring alone: scores are more honest when the people who do the job are in the room.', 'Treating the score as the goal: the controls, and checking they are really in place, reduce the risk.'],
    faqs: [
      { q: 'Should I use a 5x5 or a 4x4 matrix?', a: 'Either works if everyone uses the same one. A 5x5 matrix gives more room between levels. If your company has its own matrix, use that one.' },
      { q: 'What is residual risk?', a: 'The risk that is left after the controls are in place. Score the task again with the controls and record both scores.' },
    ],
    advanced: {
      product: 'ai-risk-assessment-software', company: false,
      title: 'Full risk assessments, not just one score',
      lead: 'In your account the same matrix sits inside a full risk assessment you can keep, share and approve.',
      features: [
        ['Ready templates by industry', 'Construction, process plants, mining, hospitals, ships, security and more, each with its own hazard fields.'],
        ['Hazards, controls and ratings together', 'Score each hazard and write down the controls already in place.'],
        ['Approval', 'Draft, review and approve, with the status shown on every assessment.'],
        ['PDF and Excel', 'Download a signed-off copy for the site file or the client.'],
        ['AI first draft', 'Describe the task and get a first draft of hazards and controls to check and edit.'],
      ],
      preview: { heading: 'Risk assessment: hazards', cols: ['Hazard', 'Who is at risk', 'Existing controls', 'Likelihood', 'Severity', 'Score'] },
    },
  },

  'noise-dose-calculator': {
    intro: 'Noise damage builds up slowly and is permanent. A noise dose tells you how much of the allowed daily noise a person has had. It adds up every task, so a few loud hours and a long quieter shift are counted together. Use it with levels measured by a sound level meter or a personal dosimeter.',
    when: ['After a noise survey, to turn task levels into a daily exposure', 'When a job changes: new machine, longer shift, more hours on a loud task', 'To decide who goes into the hearing conservation programme', 'To check that a quieter machine or shorter time really brings the dose down'],
    read: ['OSHA dose under 50 %: below the action level.', 'OSHA dose 50 % to 100 %: at or above the action level (85 dBA TWA): hearing tests, training and protectors are needed.', 'OSHA dose over 100 %: above the permissible limit (90 dBA TWA): reduce the noise at the source or the time exposed.', 'NIOSH dose over 100 %: above the stricter NIOSH recommended limit.'],
    example: 'A fitter spends 4 hours at 92 dBA and 4 hours at 85 dBA. OSHA dose = 4 / 6.06 + 4 / 16 = 91 %, an 8-hour TWA of 89.3 dBA: above the action level, just under the OSHA limit. The NIOSH dose is 302 %, three times its recommended limit. Hearing protection and a hearing test programme are needed, and the 92 dBA task is the first one to make quieter.',
    mistakes: ['Using the machine label instead of a measurement at the worker\'s ear position.', 'Forgetting overtime: 10 hours at the same level is a 25 % higher dose than 8 hours.', 'Adding decibels like normal numbers: 85 + 85 dB is about 88 dB, not 170. The dose method handles this for you.'],
    faqs: [
      { q: 'Do hearing protectors change the dose?', a: 'The dose here is the noise around the person. Protectors reduce what reaches the ear, but real-world protection is often much lower than the label. They are the last line of defence, not a reason to skip noise control.' },
      { q: 'How often should noise be measured?', a: 'When work starts, whenever machines, layout or shift patterns change, and at regular intervals set by your programme or local law.' },
    ],
    advanced: {
      product: 'hearing-conservation-software', company: true,
      title: 'A full hearing conservation programme',
      lead: 'In a company account the noise tool keeps every assessment and links it to people and hearing tests.',
      features: [
        ['Saved noise assessments', 'Each task, level and duration kept per area or person, with the date and who measured it.'],
        ['EU and OSHA results together', 'Daily exposure LEX,8h with the EU action values and limit, plus the OSHA dose and TWA.'],
        ['Hearing protector check', 'Enter the protector rating and see the estimated level at the ear.'],
        ['Hearing tests', 'Audiograms per person with the standard threshold shift and the OSHA recordable test worked out.'],
        ['Who is exposed', 'People in noise groups at 85 dB(A) or more are flagged for testing.'],
      ],
      preview: { heading: 'Noise assessments', cols: ['Area or task', 'Measured dB(A)', 'Hours', 'LEX,8h', 'OSHA dose', 'Protector'] },
    },
  },

  'confined-space-gas-test': {
    intro: 'Most deaths in confined spaces come from the air: too little oxygen, a flammable gas, or a toxic gas such as hydrogen sulphide or carbon monoxide. Often the rescuer dies too. A gas test before entry, and monitoring while people are inside, is the control that catches it. This check compares your four-gas detector readings with the entry limits on your permit.',
    when: ['Before anyone enters a tank, vessel, pit, sewer, manhole or silo', 'After a break, when the space was left empty', 'When work inside can change the air: welding, cleaning with chemicals, painting', 'When the detector alarms, to decide whether people must leave'],
    read: ['Every reading inside the limits: entry can go ahead if the rest of the permit is in place.', 'Any reading outside a limit: do not enter. Find the cause, ventilate, and test again.', 'The limits are defaults: change them to the limits on your permit or in your local law.'],
    example: 'Readings at the bottom of a pit: oxygen 19.2 %, flammable gas 4 % LEL, H2S 0 ppm, CO 12 ppm. Oxygen is below 19.5 %, so the answer is do not enter, even though the other gases are fine. Low oxygen often means something has used it up or pushed it out (rust, a purge gas, fermentation): find that cause before ventilating and testing again.',
    mistakes: ['Testing only at the opening: some gases are heavier than air and sit at the bottom, others rise to the top.', 'Using a detector that has not been bump-tested that day.', 'Treating a pass as permanent: conditions change, so keep monitoring while people are inside.'],
    faqs: [
      { q: 'What is a bump test?', a: 'A short check with test gas to prove the detector reacts and alarms. Many makers and companies require one before each day\'s use.' },
      { q: 'Why is 10 % LEL the limit and not 100 %?', a: 'Readings vary across a space and detectors have errors. 10 % of the lower explosive limit leaves a wide safety margin.' },
    ],
    advanced: {
      product: 'gas-testing-software', company: true,
      title: 'Gas tests recorded against the permit',
      lead: 'In a company account each gas test is saved with the permit, the detector and the person who tested.',
      features: [
        ['Tests linked to the permit', 'A failed test is shown on the permit, and the permit gate checks the gas test before work starts.'],
        ['Detector from the equipment register', 'Pick the detector used, so its inspection status travels with the result.'],
        ['Company limits', 'Set your own limits once; every test is checked against them.'],
        ['Pass or fail with reasons', 'Each result shows which gas failed and by how much, with time and tester.'],
        ['Enclosed spaces on ships', 'Entry records and rescue drills for vessels, with company gas limits.'],
      ],
      preview: { heading: 'Gas tests', cols: ['Time', 'Permit', 'O2 %', 'LEL %', 'H2S ppm', 'CO ppm', 'Result', 'Detector'] },
    },
  },

  'niosh-lifting-calculator': {
    intro: 'Back injuries from lifting are among the most common work injuries. The revised NIOSH lifting equation works out a recommended weight limit for one specific lift. It looks at where the hands are, how high, how far the load travels, twisting, how often, and how good the grip is. Compare the real load with that limit to get the lifting index.',
    when: ['To check a lifting task workers or supervisors are worried about', 'Before setting up a new workstation, packing line or store', 'After a back or shoulder injury, to see what part of the task drove the risk', 'To show whether a change (a lift table, a turntable) really reduced the risk'],
    read: ['Lifting index 1.0 or less: acceptable for nearly all healthy workers.', 'Between 1.0 and 3.0: increased risk; redesign the task.', 'Above 3.0: high risk for most workers; change the task now.', 'The lowest multiplier shows which part of the lift to change first.'],
    example: 'An 18 kg box lifted from 30 cm off the floor, hands 40 cm out, 80 cm up, with a 45° twist, twice a minute for a full shift. The recommended weight limit is 5.8 kg and the lifting index is 3.1: high risk. Lift from knuckle height (75 cm), with the load 30 cm out, 40 cm of travel and no twist. The limit rises to 11.6 kg and the index comes down to 1.5. That is much better, but it still needs a lighter box or fewer lifts.',
    mistakes: ['Measuring H from the body instead of from the point between the ankles.', 'Using the average lift: assess the start and the end of the lift and use the worse one.', 'Using it for one-handed, seated or very fast lifts, or for pushing and pulling, which it does not cover.'],
    faqs: [
      { q: 'Why is the load constant 23 kg?', a: 'It is the weight that nearly all healthy workers can lift under ideal conditions. Every multiplier is 1 or less, so a real lift always has a lower limit.' },
      { q: 'Does a lifting index under 1 mean no one will be hurt?', a: 'No. It means the risk is low for nearly all healthy workers. People with existing injuries, and tasks that are also tiring for other reasons, still need attention.' },
    ],
    advanced: {
      product: 'ehs-software', company: true,
      title: 'Manual handling with the rest of the workplace',
      lead: 'In a company account the lifting equation sits in the General Industry workspace, with posture scoring and the warehouse and machine tools close by.',
      features: [
        ['RULA and REBA posture scores', 'Score awkward postures from the published tables, saved per task.'],
        ['Racking inspections', 'Damage graded green, amber, red with actions.'],
        ['Forklift and pedestrian zones', 'Traffic by zone and the effect of each control.'],
        ['Machine guarding and lockout', 'Guard checks and machine lockout procedures with live lockouts.'],
        ['Corrective actions', 'Track each fix in CAPA with an owner and a due date until it is closed.'],
      ],
      preview: { heading: 'Ergonomics assessments', cols: ['Task', 'Area', 'Method', 'Score', 'Risk', 'Action'] },
    },
  },

  'incident-rate-calculator': {
    intro: 'Injury rates let you compare safety performance between sites, years and companies of different size. They divide the number of cases by the hours worked and scale the answer to a fixed number of hours. The basis matters: OSHA and the US Bureau of Labor Statistics use 200,000 hours, many other countries and clients use 1,000,000 hours for LTIFR.',
    when: ['Monthly or yearly safety reports', 'Tender and pre-qualification forms that ask for TRIR or LTIFR', 'Comparing your rate with an industry average', 'Setting targets for the next year'],
    read: ['TRIR: all recordable injuries and illnesses per 200,000 hours.', 'DART rate: cases with days away, restricted work or job transfer per 200,000 hours.', 'LTIFR: lost-time injuries, usually per 1,000,000 hours.', 'Severity rate: days lost per 200,000 hours, showing how serious the cases were.'],
    example: 'A company works 400,000 hours in a year with 7 recordable cases, 3 DART cases, 2 lost-time injuries and 45 days lost. TRIR = 7 x 200,000 / 400,000 = 3.5. DART rate = 1.5. LTIFR = 2 x 1,000,000 / 400,000 = 5.0 (1.0 on the 200,000-hour basis). Severity rate = 45 x 200,000 / 400,000 = 22.5 days per 200,000 hours.',
    mistakes: ['Comparing a rate per 200,000 hours with one per 1,000,000 hours.', 'Leaving out contractor hours on one side of the comparison but not the other.', 'Counting first-aid cases as recordable, or missing restricted-work cases.'],
    faqs: [
      { q: 'What counts as a recordable case?', a: 'Under OSHA rules: a work-related injury or illness that leads to death, days away, restricted work or transfer, medical treatment beyond first aid, loss of consciousness, or a significant diagnosis.' },
      { q: 'Is a low TRIR proof of a safe workplace?', a: 'No. Small companies can have zero cases by chance, and low rates can hide serious risks. Use leading indicators too: inspections done, actions closed, near misses reported.' },
    ],
    advanced: {
      product: 'osha-300-log-software', company: true,
      title: 'Rates worked out from your own records',
      lead: 'In a company account you do not type the numbers: the rates come from the injury cases and hours you already record.',
      features: [
        ['Injury cases', 'One case per injured person, followed until they are back at full duty, with days away and restricted counted.'],
        ['OSHA 300 log and 300A summary', 'Built from the cases, with the regulator clocks (OSHA 8 h / 24 h, RIDDOR).'],
        ['Safety KPIs panel', 'TRIR, DART, LTIFR and severity rate from classified outcomes, each showing how it is worked out.'],
        ['Leading indicators', 'Inspections, actions, near misses and training from the modules that hold the records.'],
        ['Report builder', 'Build your own reports from the incident and injury records for your management review.'],
      ],
      preview: { heading: 'Safety KPIs', cols: ['Period', 'Hours', 'Recordable', 'TRIR', 'DART', 'LTIFR'] },
    },
  },

  'chemical-compatibility-checker': {
    intro: 'Some chemicals react when they meet. An acid and a caustic give off heat. Bleach and an acid give off toxic chlorine gas. An oxidiser can make a fuel burn fiercely. In a store a leaking container can start that reaction on the shelf. This checker places each chemical in its EPA reactivity group and checks every pair against the EPA compatibility chart.',
    when: ['Before putting a new chemical in a store or cabinet', 'When planning a store layout or moving shelves', 'Before mixing two wastes in one drum', 'When writing a spill plan for a chemical area'],
    read: ['A pair with a reaction listed (heat, fire, toxic gas, flammable gas, explosion): keep them apart, in separate cabinets or with secondary containment.', 'A pair with nothing listed: the chart shows no reaction between those groups, but it does not cover every chemical. Read section 10 of each safety data sheet.', 'Check the suggested group for each chemical: you can change it by hand.'],
    example: 'Hydrochloric acid and sodium hypochlorite (bleach) are often found in the same cleaning store. The acid falls in the non-oxidising mineral acid group, the bleach in the strong oxidising agent group, and the chart lists heat and toxic gas for that pair. In real life that is chlorine gas. They should not share a shelf or a spill tray.',
    mistakes: ['Storing alphabetically: it puts incompatible chemicals side by side.', 'Forgetting waste drums and empty containers, which still hold residues.', 'Only checking the main hazard: a chemical can be both corrosive and an oxidiser.'],
    faqs: [
      { q: 'Is the EPA chart the same as the GHS storage rules?', a: 'No. GHS labels show the hazards of each chemical. The EPA chart shows what happens when two groups meet. Use both, with the supplier safety data sheet.' },
      { q: 'How far apart should incompatible chemicals be?', a: 'It depends on the quantity and local rules. Separate cabinets, separate spill trays, or a physical barrier are common. Check your local fire code and the safety data sheets.' },
    ],
    advanced: {
      product: 'chemical-safety-software', company: true,
      title: 'Your whole chemical store, checked',
      lead: 'In a company account the check runs on your own chemical register, not one pair at a time.',
      features: [
        ['Chemical register', 'Each chemical identified from PubChem, with GHS hazards, quantities and locations.'],
        ['Store planner', 'Puts each chemical in the right kind of cabinet and splits a cabinet when two chemicals in it can react.'],
        ['Container QR labels and phone scan', 'Scan a container to see its hazards and log use.'],
        ['SDS register', 'Safety data sheets linked to each chemical, with review dates.'],
        ['New chemical approval', 'Storage compatibility, stock on site and safer alternatives checked before a purchase.'],
      ],
      preview: { heading: 'Store planner', cols: ['Cabinet', 'Chemicals', 'Hazard types', 'Conflicts', 'Suggested move'] },
    },
  },

  'seveso-psm-threshold-checker': {
    intro: 'Sites that hold large amounts of dangerous substances fall under major-accident law. In the European Union it is Seveso III (COMAH in Great Britain). In the United States it is Process Safety Management (PSM). Whether you are in or out depends on how much of each substance you hold, and for Seveso, on adding up many small amounts. This checker does that sum for a first screening.',
    when: ['When a new site, tank farm or store is planned', 'Before increasing stock of a hazardous substance', 'When a new substance is brought on site', 'For a yearly check that you are still in the tier you think you are'],
    read: ['Below the Seveso thresholds: no single substance and no sum reaches 1.', 'Lower tier: you reach a lower-tier quantity or a lower-tier sum. Duties include a major-accident prevention policy and notification.', 'Upper tier: further duties, such as a safety report and emergency plans.', 'OSHA PSM: any covered chemical at or above its threshold quantity in one process brings the process under PSM.'],
    example: 'A site stores 60 tonnes of LPG. LPG is a named substance in Seveso III Part 2 (liquefied flammable gases). Its thresholds are 50 tonnes (lower tier) and 200 tonnes (upper tier). So the site is lower tier from that substance alone. In the United States, 60 tonnes is far above the 10,000 lb (about 4.5 tonnes) flammable gas threshold, so the process falls under OSHA PSM unless an exemption applies.',
    mistakes: ['Counting only the biggest tank: Seveso counts the maximum quantity that could be present on the whole site.', 'Forgetting the aggregation rule: many small amounts can add up to a tier.', 'Treating screening as the legal answer: the competent authority decides.'],
    faqs: [
      { q: 'What is COMAH?', a: 'The Control of Major Accident Hazards Regulations, which apply the Seveso rules in Great Britain. The thresholds follow the same structure.' },
      { q: 'Does a retail fuel station count under PSM?', a: 'Retail facilities are exempt from OSHA PSM, and so are some fuels used only on site for heating or as engine fuel. Check the exemptions in 29 CFR 1910.119.' },
    ],
    advanced: {
      product: 'chemical-safety-software', company: true,
      title: 'Thresholds from your real stock',
      lead: 'In a company account the major-hazard check reads quantities from your chemical register.',
      features: [
        ['Quantities from the register', 'Every chemical and its maximum quantity counted, with the Seveso category suggested from its hazards.'],
        ['Classification you can confirm', 'Accept or change the suggested Seveso category, named substance and PSM chemical.'],
        ['Warning before you buy', 'New chemical requests show if extra stock would change your tier.'],
        ['Spill response guide', 'Per chemical, with spill reports kept on record.'],
        ['Major hazards bow-ties', 'Barrier state per major accident in the oil and gas workspace.'],
      ],
      preview: { heading: 'Major-hazard thresholds', cols: ['Substance', 'Max on site (t)', 'Seveso category', 'Lower q/Q', 'Upper q/Q', 'PSM'] },
    },
  },

  'chemical-dilution-calculator': {
    intro: 'Diluting a stock solution is one of the most common jobs in labs, water treatment, cleaning and maintenance. Getting the amounts wrong wastes chemical or gives a solution that is too strong, and mixing in the wrong order can make an acid boil and spatter. The calculator uses C1V1 = C2V2 and shows the safe way to mix.',
    when: ['Making up a working solution from a concentrated stock', 'Preparing cleaning or disinfection solutions', 'Diluting acids or caustics for treatment or neutralisation', 'Checking a recipe someone else wrote'],
    read: ['Enter three of the four values and leave one empty: it is worked out.', 'C1 and C2 must use the same unit (mol/L, % or mg/L).', 'V1 is the amount of stock to measure; top up with water to V2.'],
    example: 'You need 500 mL of 1 mol/L hydrochloric acid from a 6 mol/L stock. V1 = 1 x 500 / 6 = 83.3 mL of stock. Put about 300 mL of water in the flask first, add the 83.3 mL of acid slowly while stirring, let it cool, then top up with water to 500 mL.',
    mistakes: ['Adding water to concentrated acid: always add acid to water.', 'Mixing units, for example % for the stock and mol/L for the target.', 'Using a container that does not resist the chemical, or skipping goggles and gloves.'],
    faqs: [
      { q: 'What if my stock is in % and I need mol/L?', a: 'Convert first using the density and molar mass of the stock, or use the concentrated reagents calculator in the lab tools.' },
      { q: 'Does the dilution change the hazard?', a: 'Often, yes: many chemicals are less hazardous when diluted, but some stay corrosive or toxic. Check the safety data sheet and label the new container.' },
    ],
    advanced: {
      product: 'laboratory-safety-software', company: true,
      title: 'The full chemical lab toolkit',
      lead: 'In a company account the dilution calculator is one of ten lab calculators next to your chemical register.',
      features: [
        ['Make up a solution', 'Mass needed from a formula, molarity or % w/v, with the molar mass worked out from the formula.'],
        ['Concentrated reagents', 'Strength and dilution of common stock acids and bases.'],
        ['pH, ppm to mg/m³, exposure TWA', 'Calculators for strong and weak acids and bases, buffers, air units and mixed exposures.'],
        ['Flammable limit of a gas mixture and ventilation', 'Mixture LEL, dilution ventilation and purge time.'],
        ['Spill neutraliser amount', 'How much neutraliser a spill needs.'],
      ],
      preview: { heading: 'Chemical lab calculators', cols: ['Calculator', 'Inputs', 'Result', 'Formula'] },
    },
  },
};
