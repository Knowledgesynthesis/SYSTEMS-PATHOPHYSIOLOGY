import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Callout, Cite, MiniCheck, Section, Segmented, Stat } from '@/components/kit';
import { Sofa2Calc, PhoenixCalc } from '@/components/calculators';
import { cn } from '@/lib/utils';

type Labs = { MAP: string; HR: string; Lactate: string; Platelets: string; 'P/F': string; Creatinine: string };
const STEPS: { title: string; text: string; labs: Labs; src: string[]; bad: (keyof Labs)[] }[] = [
  { title: 'Recognition', text: 'Pathogen molecules (PAMPs such as endotoxin) and molecules from damaged cells (DAMPs) bind pattern-recognition receptors (Toll-like receptors) on macrophages and endothelium. This is protective when local.', labs: { MAP: '82', HR: '98', Lactate: '1.4', Platelets: '240', 'P/F': '380', Creatinine: '0.9' }, src: ['endothelium'], bad: [] },
  { title: 'Cytokine storm and immune paralysis', text: 'TNF, IL-1 and IL-6 spill into the blood. At the same time anti-inflammatory signals and lymphocyte apoptosis suppress immunity, which is why secondary infections and viral reactivation follow. Sepsis is a dysregulated host response, not just "too much inflammation".', labs: { MAP: '76', HR: '112', Lactate: '2.1', Platelets: '210', 'P/F': '360', Creatinine: '1.0' }, src: ['sepsis3'], bad: ['HR', 'Lactate'] },
  { title: 'Endothelium leaks', text: 'The glycocalyx sheds and junctions open (angiopoietin-2 rises). Albumin and water move into tissues: edema, intravascular hypovolemia, and a lung that fills with fluid.', labs: { MAP: '70', HR: '118', Lactate: '2.6', Platelets: '190', 'P/F': '290', Creatinine: '1.2' }, src: ['endothelium'], bad: ['Lactate', 'P/F'] },
  { title: 'Vasoplegia', text: 'Inducible NO synthase, K-ATP channel opening and depleted vasopressin relax vascular smooth muscle. SVR falls, and the heart pumps a high output into a wide-open circuit. Septic cardiomyopathy can blunt that output.', labs: { MAP: '58', HR: '128', Lactate: '3.8', Platelets: '170', 'P/F': '260', Creatinine: '1.5' }, src: ['vincent'], bad: ['MAP', 'HR', 'Lactate', 'Creatinine'] },
  { title: 'Immunothrombosis', text: 'Tissue factor on monocytes and endothelium triggers thrombin; neutrophil extracellular traps (NETs) scaffold clots; antithrombin and protein C are consumed; PAI-1 shuts fibrinolysis down. Microthrombi block capillaries and platelets fall.', labs: { MAP: '60', HR: '126', Lactate: '4.4', Platelets: '88', 'P/F': '230', Creatinine: '1.9' }, src: ['sic2019', 'dicdiff'], bad: ['MAP', 'Lactate', 'Platelets', 'Creatinine'] },
  { title: 'Microcirculation and mitochondria fail', text: 'Flow becomes patchy (shunting past plugged capillaries) and mitochondria use oxygen poorly. Cells can be starved even when venous saturation looks fine. Lactate rises from hypoperfusion, adrenergic glycolysis and reduced clearance.', labs: { MAP: '62', HR: '122', Lactate: '5.2', Platelets: '72', 'P/F': '190', Creatinine: '2.4' }, src: ['lactatepitfalls'], bad: ['Lactate', 'Platelets', 'P/F', 'Creatinine'] },
  { title: 'Multiple organ dysfunction', text: 'Lung (ARDS), kidney (AKI, often with preserved renal blood flow), liver (cholestasis, hypoxic hepatitis), brain (encephalopathy), blood (DIC). Mortality climbs with each failing organ; SOFA-2 counts them.', labs: { MAP: '64 on NE', HR: '118', Lactate: '4.1', Platelets: '54', 'P/F': '140', Creatinine: '3.1' }, src: ['sofa2', 'saaki'], bad: ['MAP', 'Lactate', 'Platelets', 'P/F', 'Creatinine'] },
];

function Scene({ step }: { step: number }) {
  const on = (n: number) => (step >= n ? 1 : 0);
  const vesselH = step >= 3 ? 150 : 120;
  return (
    <svg viewBox="0 0 640 280" className="w-full" role="img" aria-label={`Sepsis mechanism, step ${step + 1}`}>
      <style>{`.fx{transition:opacity .6s, transform .6s}`}</style>
      {/* tissue */}
      <rect x="0" y="0" width="640" height="280" fill="hsl(var(--card))" />
      {/* vessel */}
      <rect x="0" y={140 - vesselH / 2} width="640" height={vesselH} fill="#7f1d1d" opacity={0.25} style={{ transition: 'all .6s' }} />
      {/* endothelium cells */}
      {Array.from({ length: 10 }).map((_, i) => {
        const gap = step >= 2 ? 10 : 2;
        const w = 64 - gap;
        return (
          <g key={i}>
            <rect x={i * 64 + gap / 2} y={140 - vesselH / 2 - 8} width={w} height={8} rx={4} fill="#fda4af" style={{ transition: 'all .6s' }} />
            <rect x={i * 64 + gap / 2} y={140 + vesselH / 2} width={w} height={8} rx={4} fill="#fda4af" style={{ transition: 'all .6s' }} />
            {/* glycocalyx hairs */}
            {step < 2 && [8, 20, 32, 44].map((h) => <line key={h} x1={i * 64 + h} x2={i * 64 + h} y1={140 - vesselH / 2} y2={140 - vesselH / 2 + 6} stroke="#86efac" strokeWidth={2} />)}
          </g>
        );
      })}
      {/* leak arrows */}
      <g className="fx" opacity={on(2)}>
        {[90, 250, 410, 570].map((x) => (
          <g key={x}>
            <path d={`M ${x} ${140 - vesselH / 2 + 4} l 0 -28`} stroke="#60a5fa" strokeWidth={3} markerEnd="url(#arr)" />
            <circle cx={x - 12} cy={140 - vesselH / 2 - 30} r={4} fill="#60a5fa" />
            <circle cx={x + 10} cy={140 - vesselH / 2 - 40} r={3} fill="#60a5fa" />
          </g>
        ))}
        <text x="320" y={140 - vesselH / 2 - 44} textAnchor="middle" fontSize="12" fill="#93c5fd">plasma and albumin leak into tissue</text>
      </g>
      <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#60a5fa" /></marker></defs>
      {/* bacteria */}
      {[[60, 120], [110, 160], [170, 130], [520, 150], [580, 120]].map(([x, y], i) => (
        <g key={i} className="fx" opacity={step <= 1 ? 1 : 0.5}>
          <rect x={x - 9} y={y - 4} width={18} height={8} rx={4} fill="#a78bfa" />
        </g>
      ))}
      {/* macrophage */}
      <g transform="translate(150 140)">
        <circle r={26} fill="#fde68a" opacity={0.85} />
        <circle r={9} fill="#b45309" opacity={0.7} />
        {[0, 60, 120, 180, 240, 300].map((a) => <rect key={a} x={-2} y={-34} width={4} height={8} fill="#a78bfa" transform={`rotate(${a})`} />)}
        <text y={44} textAnchor="middle" fontSize="11" className="fill-muted-foreground">macrophage + TLR</text>
      </g>
      {/* cytokines */}
      <g className="fx" opacity={on(1)}>
        {Array.from({ length: 22 }).map((_, i) => (
          <circle key={i} cx={190 + ((i * 53) % 430)} cy={110 + ((i * 29) % 60)} r={3.5} fill="#f97316">
            <animate attributeName="cx" values={`${190 + ((i * 53) % 430)};${200 + ((i * 53 + 60) % 430)}`} dur={`${2 + (i % 3)}s`} repeatCount="indefinite" />
          </circle>
        ))}
        <text x="400" y={140 + vesselH / 2 - 10} textAnchor="middle" fontSize="12" fill="#fdba74">TNF · IL-1 · IL-6</text>
      </g>
      {/* NO / vasoplegia */}
      <g className="fx" opacity={on(3)}>
        <text x="560" y={140 - vesselH / 2 + 18} textAnchor="middle" fontSize="12" fill="#fca5a5">NO ↑ · K-ATP open · vasopressin ↓</text>
        <path d={`M 470 ${140 - vesselH / 2 - 14} l 0 -14 M 470 ${140 + vesselH / 2 + 22} l 0 14`} stroke="#fca5a5" strokeWidth={2} />
      </g>
      {/* microthrombi */}
      <g className="fx" opacity={on(4)}>
        {[300, 360, 480].map((x, i) => (
          <g key={x} transform={`translate(${x} ${130 + i * 8})`}>
            <path d="M -18 -6 L 18 6 M -14 8 L 14 -10 M -6 -12 L 8 12" stroke="#e5e7eb" strokeWidth={1.4} />
            {[[-8, -2], [4, 3], [0, -6], [9, -4], [-4, 6]].map(([a, b], k) => <circle key={k} cx={a} cy={b} r={4} fill="#f472b6" />)}
          </g>
        ))}
        <text x="380" y={140 + vesselH / 2 + 34} textAnchor="middle" fontSize="12" fill="#f9a8d4">platelets + fibrin + NETs plug capillaries</text>
      </g>
      {/* mitochondria in tissue */}
      <g className="fx" opacity={on(5)} transform="translate(40 30)">
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${i * 40} 0)`}>
            <ellipse rx={16} ry={8} fill={step >= 5 ? '#475569' : '#22c55e'} />
            <path d="M -10 0 q 3 -6 6 0 t 6 0 t 6 0" stroke="#0f172a" fill="none" />
          </g>
        ))}
        <text x="40" y="22" textAnchor="middle" fontSize="11" fill="#94a3b8">mitochondria falter</text>
      </g>
      {/* organs */}
      <g className="fx" opacity={on(6)} transform="translate(470 18)">
        {['Lung', 'Kidney', 'Liver', 'Brain', 'Blood'].map((o, i) => (
          <g key={o} transform={`translate(${i * 32} 0)`}>
            <circle r={12} fill="#f43f5e" opacity={0.9} className="pulse-ring" />
            <circle r={12} fill="#f43f5e" />
            <text y={4} textAnchor="middle" fontSize="9" fontWeight={700} fill="white">{o.slice(0, 2)}</text>
          </g>
        ))}
      </g>
    </svg>
  );
}

const TIMELINE = {
  adult: [
    { t: 'Now', what: 'Screen (prehospital tools count). Measure lactate. Blood cultures before antimicrobials if no delay.' },
    { t: '≤1 h', what: 'Septic shock or probable sepsis: antimicrobials within 1 hour. Possible sepsis without shock: rapid assessment, antimicrobials within 3 hours if infection still likely.' },
    { t: 'First 3 h', what: 'Hypoperfusion: 30 mL/kg balanced crystalloid. If hypotension persists, start norepinephrine early, peripherally if needed.' },
    { t: 'Then', what: 'Initial MAP 65 (60–65 if age ≥65). Reassess with capillary refill, lactate, dynamic measures. After 30 mL/kg, liberal or restrictive fluid both acceptable.' },
    { t: 'Refractory', what: 'Add vasopressin (norepinephrine 0.25–0.5 µg/kg/min). Hydrocortisone if ongoing vasopressor need (≥0.25 µg/kg/min for ≥4 h). Norepinephrine or epinephrine first if cardiac dysfunction.' },
    { t: 'Recovery', what: 'Active fluid removal once shock resolves. Survivorship: medication reconciliation, mental health and function follow-up.' },
  ],
  child: [
    { t: 'Now', what: 'Recognize: Phoenix score ≥2 with suspected infection. Measure lactate at first evaluation.' },
    { t: '≤1 h', what: 'Suspected septic shock: antimicrobials within 1 hour. Probable sepsis without shock: within 3 hours after rapid evaluation.' },
    { t: 'First hour', what: 'With intensive care: up to 40–60 mL/kg in 10–20 mL/kg balanced crystalloid boluses, reassessing after each. Without ICU and not hypotensive: no bolus. Hypotensive without ICU: up to 40 mL/kg.' },
    { t: 'Vasoactive', what: 'Epinephrine or norepinephrine (insufficient evidence to choose); peripheral start is acceptable (extravasation ≈2.5%).' },
    { t: 'Steroids', what: 'Stress-dose steroids for known adrenal insufficiency. Do not give hydrocortisone once shock has resolved; evidence insufficient while unstable.' },
    { t: 'After', what: 'Cardiac and lung ultrasound to guide; ScvO2 ≥70% if a central line is in; intubated children: SpO2 88–92% after resuscitation.' },
  ],
};

export default function SepsisLesson() {
  const [step, setStep] = useState(0);
  const [who, setWho] = useState<'adult' | 'child'>('adult');
  const [calc, setCalc] = useState<'sofa' | 'phoenix'>('sofa');
  const s = STEPS[step];
  return (
    <div className="space-y-10">
      <Section title="Definitions that matter at the bedside" kicker="Core idea">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="panel p-4"><div className="font-semibold">Sepsis (adults)</div><p className="mt-1 text-sm text-muted-foreground">Life-threatening organ dysfunction from a dysregulated host response to infection: SOFA rise ≥2. <Cite ids={['sepsis3']} /></p></div>
          <div className="panel p-4"><div className="font-semibold">Septic shock (adults)</div><p className="mt-1 text-sm text-muted-foreground">Vasopressors to keep MAP ≥65 AND lactate &gt;2 mmol/L despite adequate fluid. Hospital mortality &gt;40% in the original cohorts.</p></div>
          <div className="panel p-4"><div className="font-semibold">Children (Phoenix 2024)</div><p className="mt-1 text-sm text-muted-foreground">Suspected infection + Phoenix score ≥2. Septic shock = ≥1 cardiovascular point. SIRS is no longer used. <Cite ids={['phoenix']} /></p></div>
        </div>
      </Section>

      <Section title="From pathogen to organ failure: step through it" kicker="Mechanism explorer">
        <div className="panel overflow-hidden">
          <Scene step={step} />
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-ghost" aria-label="Previous step" disabled={step === 0} onClick={() => setStep(step - 1)}><ChevronLeft className="h-4 w-4" /></button>
          <div className="flex flex-1 gap-1">
            {STEPS.map((x, i) => (
              <button key={i} onClick={() => setStep(i)} aria-label={`Step ${i + 1}: ${x.title}`} className={cn('h-2 flex-1 rounded-full transition-colors', i <= step ? 'bg-primary' : 'bg-secondary')} />
            ))}
          </div>
          <button className="btn-primary" aria-label="Next step" disabled={step === STEPS.length - 1} onClick={() => setStep(step + 1)}><ChevronRight className="h-4 w-4" /></button>
        </div>
        <div key={step} className="fade-up grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-primary">Step {step + 1} of {STEPS.length}</div>
            <h3 className="text-lg font-semibold">{s.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{s.text} <Cite ids={s.src} /></p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(s.labs) as (keyof Labs)[]).map((k) => <Stat key={k} label={k} value={s.labs[k]} tone={s.bad.includes(k) ? 'bad' : 'default'} />)}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Lab values are an illustrative adult course, not data from a specific patient.</p>
      </Section>

      <Section title="The first hours" kicker="2026 Surviving Sepsis Campaign">
        <Segmented value={who} onChange={setWho} options={[{ value: 'adult', label: 'Adults' }, { value: 'child', label: 'Children' }]} />
        <ol className="relative space-y-3 border-l-2 border-primary/40 pl-5">
          {TIMELINE[who].map((x) => (
            <li key={x.t} className="relative">
              <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-primary" />
              <div className="text-sm"><span className="mr-2 font-semibold text-primary">{x.t}</span>{x.what}</div>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-1 text-xs text-muted-foreground">Sources: <Cite ids={who === 'adult' ? ['ssc2026', 'ssc2026exec', 'ssc2021'] : ['ssc2026peds']} /></div>
        <div className="grid gap-3 md:grid-cols-2">
          <Callout kind="evidence" title="New in the 2026 adult guideline">Prehospital screening and antimicrobials when transport is &gt;60 min; age ≥65 initial MAP 60–65; balanced crystalloid then early vasopressor; HFNC over standard oxygen or NIV; awake prone trial; VT 6–8 mL/kg PBW without ARDS; no routine antipyretics, probiotics or beta-blockers; insufficient evidence for methylene blue or midodrine. Steroid and vasopressin thresholds shown above come from the 2021 guideline.</Callout>
          <Callout kind="trap">Fluid is a drug. CLOVERS and CLASSIC found no mortality difference between restrictive and liberal strategies after initial resuscitation; the harm comes from fluid given without reassessment. <Cite ids={['clovers', 'classic']} /></Callout>
        </div>
      </Section>

      <Section title="Score it" kicker="Calculators">
        <Segmented value={calc} onChange={setCalc} options={[{ value: 'sofa', label: 'SOFA-2 (adults, 2025)' }, { value: 'phoenix', label: 'Phoenix (children, 2024)' }]} />
        <div className="panel p-4">{calc === 'sofa' ? <Sofa2Calc /> : <PhoenixCalc />}</div>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <MiniCheck id="p1" />
        <MiniCheck id="p2" />
        <MiniCheck id="p3" />
        <MiniCheck id="p4" />
        <MiniCheck id="p5" />
        <MiniCheck id="p7" />
      </div>
    </div>
  );
}
