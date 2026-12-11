import { useState } from 'react';
import { Callout, Cite, MiniCheck, Section, Segmented, Stat } from '@/components/kit';
import { DicCalc } from '@/components/calculators';
import { useLoop } from '@/lib/useAnim';
import { cn } from '@/lib/utils';

type Pheno = 'normal' | 'sepsis' | 'fibrinolytic' | 'liver' | 'dilution';
const PHENO: Record<Pheno, { label: string; pro: number; anti: number; lysis: number; clots: number; bleed: number; text: string; labs: [string, string][] }> = {
  normal: { label: 'Healthy', pro: 1, anti: 1, lysis: 1, clots: 0, bleed: 0, text: 'Thrombin generation, natural anticoagulants (protein C, antithrombin, TFPI) and fibrinolysis are in balance. Clot forms only where the vessel wall is breached.', labs: [['Platelets', 'normal'], ['INR', 'normal'], ['Fibrinogen', 'normal'], ['D-dimer', 'normal']] },
  sepsis: { label: 'Sepsis DIC (thrombotic)', pro: 1.7, anti: 0.5, lysis: 0.35, clots: 9, bleed: 1, text: 'Tissue factor on monocytes and damaged endothelium drives thrombin. Protein C and antithrombin are consumed, and PAI-1 shuts down fibrinolysis. Microthrombi block capillaries: organ failure is the main harm, bleeding is less common.', labs: [['Platelets', 'falling'], ['INR', 'rising'], ['Fibrinogen', 'often normal (acute phase)'], ['D-dimer', 'high']] },
  fibrinolytic: { label: 'Trauma, obstetric, APL', pro: 1.3, anti: 0.8, lysis: 2, clots: 1, bleed: 9, text: 'Shock, tissue injury or tumor procoagulants trigger massive thrombin and then runaway fibrinolysis. Fibrinogen collapses early. The phenotype is bleeding, so replace fibrinogen and consider tranexamic acid early.', labs: [['Platelets', 'low'], ['INR', 'high'], ['Fibrinogen', 'very low'], ['D-dimer', 'very high']] },
  liver: { label: 'Cirrhosis (rebalanced)', pro: 0.6, anti: 0.6, lysis: 1, clots: 3, bleed: 3, text: 'Both procoagulant and anticoagulant factors are low. The INR only sees the first half, so it overstates bleeding risk. Patients bleed from portal hypertension and still form clots (portal vein thrombosis, VTE).', labs: [['Platelets', 'low (spleen)'], ['INR', 'high'], ['Fibrinogen', 'low to normal'], ['D-dimer', 'mildly high']] },
  dilution: { label: 'Dilution after crystalloid', pro: 0.6, anti: 0.7, lysis: 1.1, clots: 0, bleed: 6, text: 'Large-volume crystalloid or red cells alone dilute platelets, fibrinogen and factors. Add hypothermia and acidosis and clotting fails. Balanced blood-product resuscitation prevents it.', labs: [['Platelets', 'low'], ['INR', 'high'], ['Fibrinogen', 'low'], ['D-dimer', 'normal']] },
};

function Seesaw({ p }: { p: Pheno }) {
  const d = PHENO[p];
  const tilt = Math.max(-18, Math.min(18, (d.pro - d.anti * (0.5 + d.lysis / 2)) * 16));
  return (
    <svg viewBox="0 0 300 150" className="w-full">
      <polygon points="150,95 135,125 165,125" fill="hsl(var(--muted-foreground))" opacity={0.5} />
      <g style={{ transform: `rotate(${tilt}deg)`, transformOrigin: '150px 95px', transition: 'transform .6s' }}>
        <rect x="30" y="91" width="240" height="8" rx="4" fill="hsl(var(--muted-foreground))" />
        <rect x="35" y={91 - 30 * d.pro} width="70" height={30 * d.pro} rx="6" fill="#f43f5e" opacity={0.75} />
        <text x="70" y={84 - 30 * d.pro} textAnchor="middle" fontSize="11" fill="#fda4af">clot-forming</text>
        <rect x="195" y={91 - 30 * d.anti} width="34" height={30 * d.anti} rx="6" fill="#38bdf8" opacity={0.75} />
        <rect x="231" y={91 - 30 * d.lysis * 0.6} width="34" height={30 * d.lysis * 0.6} rx="6" fill="#a78bfa" opacity={0.75} />
        <text x="230" y={84 - 30 * Math.max(d.anti, d.lysis * 0.6)} textAnchor="middle" fontSize="11" fill="#bae6fd">anticoag · lysis</text>
      </g>
      <text x="150" y="145" textAnchor="middle" fontSize="11" className="fill-muted-foreground">{tilt > 4 ? 'tilts to thrombosis' : tilt < -4 ? 'tilts to bleeding' : 'balanced (but fragile if both sides are low)'}</text>
    </svg>
  );
}

function Capillary({ p }: { p: Pheno }) {
  const d = PHENO[p];
  const phase = useLoop(3000);
  const slow = Math.max(0.2, 1 - d.clots / 12);
  return (
    <svg viewBox="0 0 400 150" className="w-full" role="img" aria-label="Capillary">
      <path d="M0 50 C 100 40, 300 40, 400 50 L 400 100 C 300 110, 100 110, 0 100 Z" fill="#7f1d1d" opacity={0.25} stroke="#f87171" strokeOpacity={0.4} />
      {Array.from({ length: 10 }).map((_, i) => {
        const x = ((i / 10 + phase * slow) % 1) * 420 - 10;
        return <ellipse key={i} cx={x} cy={65 + (i % 3) * 12} rx={9} ry={5} fill="#ef4444" />;
      })}
      {Array.from({ length: d.clots }).map((_, i) => (
        <g key={'c' + i}>
          <circle cx={40 + i * 38} cy={i % 2 ? 58 : 92} r={8} fill="#fcd34d" opacity={0.8} />
          <path d={`M ${32 + i * 38} ${i % 2 ? 54 : 96} l 16 ${i % 2 ? 8 : -8}`} stroke="#fef3c7" strokeWidth={1} />
        </g>
      ))}
      {Array.from({ length: d.bleed }).map((_, i) => {
        const y = 105 + ((phase * 40 + i * 9) % 40);
        return <circle key={'b' + i} cx={30 + i * 42} cy={y} r={3 + (i % 2)} fill="#dc2626" opacity={1 - (y - 105) / 45} />;
      })}
      {d.clots > 0 && <text x="200" y="22" textAnchor="middle" fontSize="11" fill="#fcd34d">microthrombi (platelets + fibrin) slow flow</text>}
      {d.bleed > 2 && <text x="200" y="145" textAnchor="middle" fontSize="11" fill="#fca5a5">oozing from wounds, lines, mucosa</text>}
    </svg>
  );
}

type Dx = 'Sepsis DIC' | 'TTP / TMA' | 'HIT' | 'Liver disease' | 'Dilution' | 'Hyperfibrinolysis';
const CASES: { labs: [string, string][]; clue: string; dx: Dx; why: string }[] = [
  { labs: [['Platelets', '64'], ['INR', '1.6'], ['Fibrinogen', '4.1 g/L'], ['D-dimer', 'very high'], ['Smear', 'few schistocytes']], clue: 'Day 2 of pneumococcal septic shock, rising lactate, mottled knees', dx: 'Sepsis DIC', why: 'Consumptive pattern with an acute-phase fibrinogen that hides the consumption. Treat the infection.' },
  { labs: [['Platelets', '18'], ['INR', '1.0'], ['Fibrinogen', '3.2 g/L'], ['LDH', '1,450'], ['Smear', 'many schistocytes']], clue: 'Confusion, fever, normal clotting times', dx: 'TTP / TMA', why: 'Severe thrombocytopenia and hemolysis with normal coagulation times. Send ADAMTS13 and start plasma exchange without waiting when TTP is likely.' },
  { labs: [['Platelets', '210 → 85'], ['INR', '1.1'], ['Fibrinogen', '3.8 g/L'], ['D-dimer', 'high'], ['Timing', 'day 7 of heparin']], clue: 'Platelets fell by >50% and a new leg DVT appeared', dx: 'HIT', why: '50% fall 5–10 days into heparin plus new thrombosis. Stop all heparin and start a non-heparin anticoagulant; do not give platelets for the count.' },
  { labs: [['Platelets', '72'], ['INR', '2.1'], ['Fibrinogen', '1.6 g/L'], ['Albumin', '22 g/L'], ['Clue', 'splenomegaly']], clue: 'Ascites and spider angiomas, no active bleeding', dx: 'Liver disease', why: 'Low synthesis and splenic sequestration. Hemostasis is rebalanced; plasma to "fix" the INR is not indicated without bleeding.' },
  { labs: [['Platelets', '58'], ['INR', '1.9'], ['Fibrinogen', '0.9 g/L'], ['D-dimer', 'normal'], ['Given', '7 L crystalloid + 4 RBC']], clue: 'Trauma laparotomy, cold and acidotic', dx: 'Dilution', why: 'Everything is diluted but there is no consumption signal. Prevent it with balanced plasma, platelets and red cells.' },
  { labs: [['Platelets', '88'], ['INR', '1.8'], ['Fibrinogen', '0.6 g/L'], ['D-dimer', 'extreme'], ['Clue', 'oozing everywhere']], clue: 'Postpartum hemorrhage 40 minutes after delivery', dx: 'Hyperfibrinolysis', why: 'Fibrinogen collapse with extreme D-dimer: replace fibrinogen and give tranexamic acid early.' },
];

function FingerprintGame() {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<Dx | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const c = CASES[i];
  const dxs: Dx[] = ['Sepsis DIC', 'TTP / TMA', 'HIT', 'Liver disease', 'Dilution', 'Hyperfibrinolysis'];
  return (
    <div className="panel space-y-3 p-4">
      <div className="flex items-center justify-between"><div className="font-semibold">Read the lab fingerprint</div><div className="num text-sm text-muted-foreground">{score.right}/{score.total}</div></div>
      <p className="text-sm">{c.clue}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{c.labs.map(([k, v]) => <Stat key={k} label={k} value={v} />)}</div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {dxs.map((d) => (
          <button key={d} disabled={pick !== null} onClick={() => { setPick(d); setScore((s) => ({ right: s.right + (d === c.dx ? 1 : 0), total: s.total + 1 })); }}
            className={cn('btn-outline', pick && d === c.dx && 'border-emerald-500 bg-emerald-500/15', pick === d && d !== c.dx && 'border-rose-500 bg-rose-500/15')}>{d}</button>
        ))}
      </div>
      {pick && (
        <div className="fade-up flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>{pick === c.dx ? 'Correct.' : `It was ${c.dx}.`} {c.why}</span>
          <button className="btn-primary" onClick={() => { setI((i + 1) % CASES.length); setPick(null); }}>Next patient</button>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Values are illustrative teaching patterns.</p>
    </div>
  );
}

export default function CoagLesson() {
  const [p, setP] = useState<Pheno>('sepsis');
  const d = PHENO[p];
  return (
    <div className="space-y-10">
      <Section title="Clotting is a balance, and shock tips it" kicker="Core idea">
        <p className="text-muted-foreground">Ask two questions about any coagulopathy: which way is it tipping (clots or bleeding), and is it consumption, failed production or dilution? The answer changes treatment more than any single number.</p>
      </Section>

      <Section title="Phenotype explorer" kicker="Interactive">
        <Segmented size="sm" value={p} onChange={setP} options={(Object.keys(PHENO) as Pheno[]).map((k) => ({ value: k, label: PHENO[k].label }))} />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="panel p-3"><Seesaw p={p} /></div>
          <div className="panel p-3"><Capillary p={p} /></div>
        </div>
        <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
          <p className="text-sm text-muted-foreground">{d.text}</p>
          <div className="grid grid-cols-2 gap-2">{d.labs.map(([k, v]) => <Stat key={k} label={k} value={v} />)}</div>
        </div>
        <Cite ids={['dicdiff', 'sic2019']} />
      </Section>

      <Section title="Score it early" kicker="Calculators">
        <p className="text-sm text-muted-foreground">SIC flags the early, organ-failure phase of sepsis coagulopathy. Overt DIC (ISTH) is later and more specific. Repeat scores daily: the trend matters more than one value.</p>
        <DicCalc />
      </Section>

      <Section title="Who else drops platelets?" kicker="Pattern game">
        <FingerprintGame />
        <div className="grid gap-3 md:grid-cols-2">
          <Callout kind="trap">Normal INR and fibrinogen with schistocytes and a very low platelet count is not DIC. Think TTP, HUS or another thrombotic microangiopathy.</Callout>
          <Callout kind="evidence">No anticoagulant (antithrombin, thrombomodulin, heparin) has shown a clear survival benefit in sepsis coagulopathy across large international trials. Treat the cause; give platelets or plasma for bleeding or before procedures, not to correct numbers. <Cite ids={['sic2019', 'dicdiff']} /></Callout>
          <Callout kind="pearl">In massive bleeding, early balanced products (plasma : platelets : red cells near 1:1:1) achieved hemostasis more often and lowered death from exsanguination at 24 h. <Cite ids={['proppr', 'crash2']} /></Callout>
          <Callout kind="kids">Neonates have physiologically low vitamin K-dependent factors and a longer PT; use age-specific reference ranges before labeling a coagulopathy.</Callout>
        </div>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        {['c1', 'c2', 'c3', 'c4', 'c5'].map((id) => <MiniCheck key={id} id={id} />)}
      </div>
    </div>
  );
}
