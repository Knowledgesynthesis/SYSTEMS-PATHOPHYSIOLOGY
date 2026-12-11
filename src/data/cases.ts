export type Vitals = { hr: number; sbp: number; dbp: number; spo2: number; rr: number; temp: number; note?: string };
export type Choice = { label: string; good: boolean; feedback: string; worse?: Partial<Vitals> };
export type Step = { title: string; text: string; vitals: Vitals; labs: [string, string, ('bad' | 'warn' | 'ok')?][]; question: string; choices: Choice[]; src?: string[] };
export type Case = { id: string; title: string; who: string; tags: string[]; steps: Step[]; debrief: string[]; src: string[] };

export const CASES: Case[] = [
  {
    id: 'peds-septic', title: 'The quiet 4-year-old', who: '4-year-old, 16 kg, fever for 2 days, now sleepy', tags: ['Pediatric', 'Septic shock', 'Phoenix'],
    src: ['ssc2026peds', 'phoenix'],
    steps: [
      {
        title: 'Emergency department, minute 0', text: 'Fever 39.6 °C, mottled legs, capillary refill 4 s, cool hands, drowsy but rousable. The nearest pediatric ICU bed is in this hospital.',
        vitals: { hr: 172, sbp: 78, dbp: 40, spo2: 93, rr: 42, temp: 39.6 },
        labs: [['Lactate', '4.6', 'bad'], ['Glucose', '68 mg/dL', 'warn'], ['Platelets', 'pending']],
        question: 'What happens in the first hour?',
        choices: [
          { label: 'IV/IO access, blood culture, antimicrobials within 1 hour, 10–20 mL/kg balanced crystalloid boluses reassessed after each, treat glucose', good: true, feedback: 'Suspected septic shock: antimicrobials within the hour. With intensive care available, give boluses in 10–20 mL/kg steps up to 40–60 mL/kg, stopping at signs of fluid overload.' },
          { label: 'Wait for CRP and a repeat lactate before antibiotics', good: false, feedback: 'Shock with fever is treated now. Each hour of delay in septic shock is associated with higher mortality; markers do not change the first-hour plan.', worse: { hr: 180, sbp: 70, dbp: 34 } },
          { label: '60 mL/kg pushed over 10 minutes, then reassess', good: false, feedback: 'Volume without reassessment risks overload. Give it in 10–20 mL/kg aliquots and look for crackles, a growing liver and rising work of breathing after each.', worse: { spo2: 88, rr: 50 } },
        ],
      },
      {
        title: 'Minute 35, after 40 mL/kg', text: 'Capillary refill 3 s. New fine crackles at both bases and the liver edge is now 3 cm below the costal margin.',
        vitals: { hr: 162, sbp: 76, dbp: 36, spo2: 92, rr: 46, temp: 39.2 },
        labs: [['Lactate', '3.9', 'bad'], ['Ultrasound', 'B-lines, dilated IVC', 'warn']],
        question: 'Next step?',
        choices: [
          { label: 'Start epinephrine or norepinephrine through the peripheral line or IO now', good: true, feedback: 'Fluid-refractory shock with signs of overload: start a vasoactive. Epinephrine and norepinephrine are both acceptable, and a peripheral start is fine while central access is arranged.' },
          { label: 'Another 20 mL/kg bolus', good: false, feedback: 'Crackles, hepatomegaly and B-lines mean the child is no longer fluid-responsive. More volume worsens oxygenation without raising output.', worse: { spo2: 86, rr: 54 } },
          { label: 'Start dopamine and wait for a central line', good: false, feedback: 'Epinephrine or norepinephrine are preferred over dopamine, and waiting for a central line delays treatment.' },
        ],
      },
      {
        title: 'Hour 2, PICU', text: 'On epinephrine 0.1 µg/kg/min, high-flow nasal cannula at FiO2 0.5 with SpO2 95%. GCS 14.',
        vitals: { hr: 148, sbp: 88, dbp: 46, spo2: 95, rr: 36, temp: 38.7, note: 'MAP 60' },
        labs: [['Lactate', '3.1', 'warn'], ['Platelets', '85', 'warn'], ['INR', '1.4', 'warn'], ['D-dimer', '3.5 mg/L FEU', 'warn'], ['S/F', '190 on HFNC', 'warn']],
        question: 'Phoenix sepsis score and category?',
        choices: [
          { label: '4 points: septic shock', good: true, feedback: 'Respiratory 1 (S/F <292 on support, not intubated), cardiovascular 1 (one vasoactive; lactate <5; MAP above the age cutoff), coagulation 2 (platelets <100, INR >1.3, D-dimer >2, capped at 2), neurologic 0. ≥2 points with ≥1 cardiovascular point = septic shock.' },
          { label: '2 points: sepsis without shock', good: false, feedback: 'Count again: coagulation caps at 2 and the vasoactive gives a cardiovascular point, which makes it shock.' },
          { label: '6 points: septic shock', good: false, feedback: 'Respiratory scores 2 or 3 only on invasive ventilation. On high-flow it scores 1.' },
        ],
      },
    ],
    debrief: ['Fever plus poor perfusion is septic shock until proven otherwise; antimicrobials within an hour.', 'Give fluid in steps and stop at signs of overload; then start epinephrine or norepinephrine peripherally.', 'Phoenix: ≥2 points = sepsis, plus ≥1 cardiovascular point = septic shock. SIRS is no longer used.'],
  },
  {
    id: 'adult-pneumonia', title: 'Pneumonia that spreads to every organ', who: '62-year-old man, 80 kg, 175 cm, 3 days of cough', tags: ['Adult', 'Septic shock', 'ARDS', 'AKI'],
    src: ['ssc2026', 'ssc2021', 'sepsispam', 'arma', 'proseva', 'starrt'],
    steps: [
      {
        title: 'Emergency department', text: 'Confused, RR 32, right lower lobe consolidation. Capillary refill 5 s.',
        vitals: { hr: 124, sbp: 82, dbp: 46, spo2: 89, rr: 32, temp: 38.9, note: 'MAP 58' },
        labs: [['Lactate', '4.6', 'bad'], ['Creatinine', '1.4 (baseline 0.9)', 'warn'], ['WBC', '21', 'warn']],
        question: 'First hour?',
        choices: [
          { label: 'Cultures if no delay, antimicrobials within 1 hour, balanced crystalloid up to 30 mL/kg with reassessment, early norepinephrine if MAP stays <65', good: true, feedback: 'This is septic shock until proven otherwise. Start norepinephrine early, peripherally if needed, rather than waiting for all the fluid to go in.' },
          { label: 'CT chest first, antibiotics once the radiology report is back', good: false, feedback: 'Imaging must not delay antimicrobials in shock.', worse: { sbp: 74, dbp: 40 } },
          { label: 'Fluid until CVP reaches 8–12, then decide on vasopressors', good: false, feedback: 'Protocolized CVP targets (early goal-directed therapy) did not improve survival and drive fluid overload.' },
        ],
      },
      {
        title: 'Hour 3', text: '2.4 L given. Norepinephrine running.',
        vitals: { hr: 112, sbp: 96, dbp: 52, spo2: 92, rr: 30, temp: 38.6, note: 'MAP 66' },
        labs: [['Norepinephrine', '0.32 µg/kg/min', 'bad'], ['Lactate', '3.4', 'warn']],
        question: 'MAP target and next drug?',
        choices: [
          { label: 'Target MAP 65; add vasopressin and start hydrocortisone for ongoing high-dose norepinephrine', good: true, feedback: 'A higher target (80–85) did not lower mortality and caused more atrial fibrillation. Add vasopressin at norepinephrine 0.25–0.5 µg/kg/min; hydrocortisone for norepinephrine ≥0.25 µg/kg/min for ≥4 h.' },
          { label: 'Target MAP 80–85 and double norepinephrine', good: false, feedback: 'SEPSISPAM: no survival benefit from the higher target, more arrhythmia. Patients with chronic hypertension needed less dialysis, which is why some clinicians individualize.' },
          { label: 'Another 3 L of fluid first', good: false, feedback: 'He has received his initial fluid and now needs vasopressor support. Ongoing fluid should be guided by response, not given by default.', worse: { spo2: 86 } },
        ],
      },
      {
        title: 'Hour 8, intubated', text: 'Bilateral infiltrates, not explained by heart failure (normal LV on echo). FiO2 0.8, PEEP 10.',
        vitals: { hr: 104, sbp: 104, dbp: 56, spo2: 91, rr: 24, temp: 38.2, note: 'P/F 110' },
        labs: [['P/F', '110', 'bad'], ['Plateau', '—'], ['PBW', '70.6 kg']],
        question: 'Ventilator plan?',
        choices: [
          { label: 'VT 420 mL (6 mL/kg PBW), plateau ≤30, driving pressure ≤15, prone ≥12 h/day', good: true, feedback: 'Severe ARDS with P/F <150: low tidal volume by predicted (not actual) weight, keep plateau and driving pressure low, and prone early for long sessions.' },
          { label: 'VT 640 mL (8 mL/kg of actual weight), stay supine', good: false, feedback: 'Use predicted body weight. 640 mL is 9 mL/kg PBW. Proning in P/F <150 halved 28-day mortality in PROSEVA.' },
          { label: 'High-frequency oscillation as the first strategy', good: false, feedback: 'Routine early oscillation did not help and may harm adults with ARDS; guidelines recommend against it.' },
        ],
      },
      {
        title: 'Day 2', text: 'Shock improving: norepinephrine 0.08. Net +7.5 L since admission.',
        vitals: { hr: 96, sbp: 112, dbp: 60, spo2: 93, rr: 22, temp: 37.8, note: 'CVP 16' },
        labs: [['Creatinine', '2.1 (baseline 0.9)', 'bad'], ['Urine', '0.3 mL/kg/h × 14 h', 'bad'], ['Potassium', '5.1'], ['pH', '7.31']],
        question: 'KDIGO stage and plan?',
        choices: [
          { label: 'Stage 2. Stop routine fluid, start removing fluid as shock resolves, avoid nephrotoxins, dialysis only for an urgent indication', good: true, feedback: 'Creatinine 2.3× baseline and UO <0.5 mL/kg/h for ≥12 h are both stage 2. Accelerated dialysis without an urgent indication did not improve survival and left more patients dialysis-dependent (STARRT-AKI).' },
          { label: 'Stage 1. Give 2 L for oliguria', good: false, feedback: 'CVP 16 lowers kidney perfusion pressure; more fluid raises venous congestion and worsens the lung.', worse: { spo2: 88 } },
          { label: 'Stage 3. Start dialysis now', good: false, feedback: 'This is stage 2 and he has no urgent indication (refractory potassium, acidosis, overload or uremia).' },
        ],
      },
    ],
    debrief: ['Antimicrobials and early norepinephrine come first; aim for MAP 65.', 'Add vasopressin and hydrocortisone when norepinephrine needs stay high.', 'ARDS: 6 mL/kg predicted weight, plateau ≤30, driving pressure ≤15, prone when P/F <150.', 'Once shock resolves, fluid becomes a toxin: deresuscitate.'],
  },
  {
    id: 'stemi-cs', title: 'Pump failure and the liver that followed', who: '64-year-old woman, anterior STEMI 3 hours ago', tags: ['Adult', 'Cardiogenic shock', 'Hypoxic hepatitis', 'Cardiorenal'],
    src: ['scai', 'danger', 'iabp', 'eclsshock', 'hh', 'cardiorenal'],
    steps: [
      {
        title: 'Cath lab arrival', text: 'Cool and clammy, crackles to mid-lung fields, urine 15 mL in the last hour. Alert.',
        vitals: { hr: 114, sbp: 84, dbp: 58, spo2: 90, rr: 28, temp: 36.4, note: 'MAP 67' },
        labs: [['Lactate', '3.8', 'bad'], ['Troponin', 'very high'], ['Echo', 'EF 20%, no tamponade', 'bad']],
        question: 'SCAI stage?',
        choices: [
          { label: 'C: classic cardiogenic shock', good: true, feedback: 'Hypoperfusion (lactate, cool skin, oliguria) needing intervention beyond volume. Stage C is defined by hypoperfusion, not only by blood pressure.' },
          { label: 'B: beginning shock', good: false, feedback: 'Stage B has hypotension or tachycardia without hypoperfusion. A lactate of 3.8 and oliguria are hypoperfusion.' },
          { label: 'E: extremis', good: false, feedback: 'Stage E is circulatory collapse, often with ongoing CPR or escalating multiple supports.' },
        ],
      },
      {
        title: 'Minute 20', text: 'Culprit is a proximal LAD occlusion.',
        vitals: { hr: 118, sbp: 80, dbp: 54, spo2: 89, rr: 30, temp: 36.4 },
        labs: [['Lactate', '4.2', 'bad']],
        question: 'Best combination?',
        choices: [
          { label: 'Open the culprit artery now, norepinephrine for MAP, no fluid bolus; discuss a microaxial flow pump given she is not comatose', good: true, feedback: 'Early revascularization is the treatment. DanGer Shock: a microaxial pump lowered 180-day death (45.8% vs 58.5%) in STEMI shock without coma, at the price of more bleeding, limb ischemia and dialysis.' },
          { label: 'Routine intra-aortic balloon pump, PCI tomorrow', good: false, feedback: 'IABP-SHOCK II showed no mortality benefit; delaying revascularization costs myocardium.', worse: { sbp: 72, dbp: 48 } },
          { label: 'Routine VA-ECMO for everyone', good: false, feedback: 'ECLS-SHOCK: early VA-ECMO did not lower 30-day death and more than doubled moderate or severe bleeding.' },
        ],
      },
      {
        title: 'Day 1', text: 'Artery open, on norepinephrine and dobutamine. Jugular venous pressure high.',
        vitals: { hr: 102, sbp: 98, dbp: 60, spo2: 94, rr: 22, temp: 37.0, note: 'CVP 18' },
        labs: [['AST', '3,900', 'bad'], ['ALT', '2,800', 'bad'], ['LDH', '4,600', 'bad'], ['INR', '1.9', 'warn'], ['Creatinine', '1.9 (0.9)', 'bad']],
        question: 'What explains the liver and kidney?',
        choices: [
          { label: 'Hypoxic hepatitis and cardiorenal syndrome type 1 from low output plus venous congestion', good: true, feedback: 'Aminotransferases >20× normal with very high LDH within a day of shock, and creatinine rising with high CVP. Both improve as output rises and congestion falls.' },
          { label: 'Acute viral hepatitis and hepatorenal syndrome', good: false, feedback: 'The timing and LDH fit ischemia. HRS is a diagnosis made in advanced liver disease, not cardiogenic shock.' },
          { label: 'Statin hepatotoxicity and contrast nephropathy only', good: false, feedback: 'Neither explains an ALT of 2,800 within a day of shock; contrast is at most a minor contributor here.' },
        ],
      },
    ],
    debrief: ['Stage shock by hypoperfusion (SCAI), not by blood pressure alone.', 'Revascularize the culprit; select mechanical support by trial evidence and weigh its complications.', 'An ALT in the thousands after low output is hypoxic hepatitis; look for the congestion too.'],
  },
  {
    id: 'trauma', title: 'Normal blood pressure, 1.5 liters gone', who: '30-year-old, motorcycle crash, left upper quadrant pain', tags: ['Adult', 'Hemorrhagic shock', 'Coagulopathy'],
    src: ['proppr', 'crash2', 'dicdiff'],
    steps: [
      {
        title: 'Trauma bay, minute 0', text: 'Anxious, pale, cool hands. FAST positive in the left upper quadrant. No head injury.',
        vitals: { hr: 128, sbp: 102, dbp: 82, spo2: 97, rr: 26, temp: 35.9, note: 'pulse pressure 20' },
        labs: [['Hb', '12.8', 'ok'], ['Lactate', '4.1', 'bad'], ['Base deficit', '−7', 'bad']],
        question: 'Systolic 102. What do you do?',
        choices: [
          { label: 'Activate massive transfusion, give tranexamic acid now, balanced products, and go for hemorrhage control', good: true, feedback: 'Tachycardia, narrow pulse pressure, lactate and base deficit show class III-type hemorrhage. Hemoglobin has not equilibrated yet. Tranexamic acid works only within 3 hours of injury.' },
          { label: 'BP is fine: 2 L crystalloid and CT', good: false, feedback: 'Compensation hides a large loss. Crystalloid dilutes clotting factors and delays control.', worse: { hr: 142, sbp: 84, dbp: 66 } },
          { label: 'Wait for a repeat hemoglobin to decide', good: false, feedback: 'Early hemoglobin is near normal because plasma and cells are lost together.' },
        ],
      },
      {
        title: 'Minute 30', text: 'The ambulance gave 3 L of crystalloid before arrival. Oozing from IV sites. Patient is cold.',
        vitals: { hr: 136, sbp: 88, dbp: 60, spo2: 96, rr: 28, temp: 34.8 },
        labs: [['INR', '1.9', 'bad'], ['Fibrinogen', '0.9 g/L', 'bad'], ['Platelets', '74', 'warn'], ['Ionized Ca', '0.92 mmol/L', 'warn']],
        question: 'Fix the clotting how?',
        choices: [
          { label: 'Plasma : platelets : red cells near 1:1:1, fibrinogen replacement, calcium, active warming, while surgery controls the spleen', good: true, feedback: 'Trauma coagulopathy plus dilution, hypothermia and low calcium. PROPPR: 1:1:1 achieved hemostasis more often and lowered death from exsanguination at 24 h.' },
          { label: 'Vitamin K and wait for INR to correct', good: false, feedback: 'Vitamin K takes hours and does not replace fibrinogen or platelets.' },
          { label: 'More crystalloid to raise BP to 120 systolic', good: false, feedback: 'Higher pressure before control increases bleeding; more crystalloid deepens dilution.', worse: { sbp: 78, dbp: 50 } },
        ],
      },
    ],
    debrief: ['Early hemorrhage looks stable: read heart rate, pulse pressure, lactate and base deficit.', 'Tranexamic acid within 3 hours, balanced blood products, warming and calcium; control the source.', 'Crystalloid in hemorrhage dilutes clotting and should be minimized.'],
  },
];
