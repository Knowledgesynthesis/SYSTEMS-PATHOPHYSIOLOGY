import { Cite, Section } from '@/components/kit';
import { DicCalc, KdigoCalc, OxyIndexCalc, PbwCalc, PhoenixCalc, Sofa2Calc, UrineIndexCalc } from '@/components/calculators';

const THRESHOLDS: [string, string, string][] = [
  ['Septic shock (adult, Sepsis-3)', 'Vasopressor for MAP ≥65 and lactate >2 mmol/L after adequate fluid', 'sepsis3'],
  ['Pediatric sepsis / shock (Phoenix)', 'Phoenix ≥2 with suspected infection; shock if ≥1 cardiovascular point', 'phoenix'],
  ['Initial MAP target (adult)', '65 mmHg', 'ssc2026'],
  ['Add vasopressin (adult)', 'Norepinephrine 0.25–0.5 µg/kg/min', 'ssc2021'],
  ['ARDS (Global)', 'P/F ≤300 or S/F ≤315 (SpO₂ ≤97%) on HFNO ≥30 L/min, NIV/CPAP PEEP ≥5, or invasive ventilation', 'globalards'],
  ['Prone positioning', 'P/F <150 (adult), ≥12–16 h/day', 'proseva'],
  ['Adult lung-protective ventilation', 'VT 4–8 (start 6) mL/kg PBW, plateau ≤30, driving pressure ≤15', 'arma'],
  ['Pediatric ventilation (PALICC-2)', 'VT 6–8 mL/kg, plateau ≤28 (29–32 if stiff chest wall), driving pressure ≤15', 'palicc2'],
  ['PARDS severity (invasive)', 'OI <16 or OSI <12 mild/moderate; OI ≥16 or OSI ≥12 severe', 'palicc2'],
  ['AKI (KDIGO)', 'Cr +0.3 mg/dL in 48 h, or ≥1.5× baseline in 7 days, or UO <0.5 mL/kg/h ×6 h', 'kdigo2012'],
  ['Overt DIC (ISTH)', 'Score ≥5', 'isthdic'],
  ['SIC', 'Score ≥4 with platelets + INR >2', 'sic2019'],
  ['Hypoxic hepatitis', 'Aminotransferases >20× upper limit after a cardiac, circulatory or respiratory insult', 'hh'],
  ['Acute liver failure (adult)', 'INR ≥1.5 + encephalopathy, no cirrhosis, <26 weeks', 'alf'],
];

export default function Tools() {
  return (
    <div className="space-y-10">
      <header className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">Bedside tools</div>
        <h1 className="text-3xl font-bold">Scores and calculators</h1>
        <p className="max-w-3xl text-muted-foreground">Every calculator shows which criterion earned each point.</p>
      </header>
      <Section title="Key thresholds" id="thresholds">
        <div className="panel overflow-x-auto">
          <table className="w-full text-sm">
            <tbody>{THRESHOLDS.map(([a, b, c]) => <tr key={a} className="border-b border-border/60 last:border-0"><td className="p-3 align-top font-medium">{a}</td><td className="p-3 text-muted-foreground">{b} <Cite ids={[c]} /></td></tr>)}</tbody>
          </table>
        </div>
      </Section>
      <Section title="SOFA-2 (adults, 2025)" id="sofa2"><Sofa2Calc /></Section>
      <Section title="Phoenix sepsis score (children, 2024)" id="phoenix"><PhoenixCalc /></Section>
      <Section title="DIC and sepsis-induced coagulopathy" id="dic"><DicCalc /></Section>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="KDIGO AKI stage" id="kdigo"><div className="panel p-4"><KdigoCalc /></div></Section>
        <Section title="FENa and FEUrea" id="fena"><div className="panel p-4"><UrineIndexCalc /></div></Section>
        <Section title="Oxygenation index (OI / OSI)" id="oi"><div className="panel p-4"><OxyIndexCalc /></div></Section>
        <Section title="Predicted body weight and tidal volume" id="pbw"><div className="panel p-4"><PbwCalc /></div></Section>
      </div>
    </div>
  );
}
