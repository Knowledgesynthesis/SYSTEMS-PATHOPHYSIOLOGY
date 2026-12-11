import { useMemo, useState } from 'react';
import { Callout, Cite, MiniCheck, Section, Segmented, Slider, Stat } from '@/components/kit';
import { LineChart } from '@/components/viz/LineChart';
import { KdigoCalc, UrineIndexCalc } from '@/components/calculators';
import { creatinineCourse } from '@/lib/models';
import { cn, fmt } from '@/lib/utils';

type Type = 'prerenal' | 'atn' | 'sa' | 'postrenal';
const TYPES: Record<Type, { label: string; text: string; una: string; fena: string; sed: string; flow: string }> = {
  prerenal: { label: 'Hemodynamic ("prerenal")', text: 'Low perfusion pressure: afferent arteriole constricts less effectively, GFR falls, tubules reclaim sodium and water avidly. Reverses within 24–72 h if perfusion is restored.', una: '<20', fena: '<1%', sed: 'bland, hyaline casts', flow: 'low' },
  atn: { label: 'Ischemic or toxic tubular injury', text: 'Sustained ischemia or toxins (aminoglycosides, contrast, heme pigment) injure tubular cells. Debris casts obstruct tubules and filtrate leaks back. Recovery takes days to weeks.', una: '>40', fena: '>2%', sed: 'muddy brown granular casts', flow: 'variable' },
  sa: { label: 'Sepsis-associated AKI', text: 'Can occur with normal or even high renal blood flow: inflammation, microvascular shunting and tubular stress drive it. FENa is often low early, so "prerenal" indices mislead.', una: 'often <20', fena: 'often <1%', sed: 'variable', flow: 'normal or high' },
  postrenal: { label: 'Obstruction', text: 'Back-pressure stops filtration. Always rule out with bladder scan or ultrasound: it is quick and reversible.', una: 'variable', fena: 'variable', sed: 'variable', flow: 'normal early' },
};

function Nephron({ t }: { t: Type }) {
  const lowFlow = t === 'prerenal';
  const tubuleDamage = t === 'atn' || t === 'sa';
  const blocked = t === 'postrenal';
  return (
    <svg viewBox="0 0 600 200" className="w-full" role="img" aria-label={`Nephron, ${t}`}>
      <style>{`.nf{stroke-dasharray:6 10;animation:dash ${lowFlow ? 3 : 1.2}s linear infinite}`}</style>
      {/* afferent */}
      <path d="M 10 60 L 90 80" stroke="#ef4444" strokeWidth={lowFlow ? 5 : 10} strokeLinecap="round" opacity={0.7} />
      <path d="M 10 60 L 90 80" stroke="#fecaca" strokeWidth={2} className="nf" />
      {/* glomerulus */}
      <circle cx="115" cy="90" r="30" fill="none" stroke="#fca5a5" strokeWidth={3} />
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={105 + (i % 2) * 18} cy={82 + Math.floor(i / 2) * 16} r={7} fill="#ef4444" opacity={0.6} />)}
      <text x="115" y="140" textAnchor="middle" fontSize="11" className="fill-muted-foreground">glomerulus</text>
      {/* tubule */}
      <path d="M 145 90 C 220 90, 220 40, 290 40 C 360 40, 350 170, 420 170 C 480 170, 480 90, 560 90" fill="none" stroke={tubuleDamage ? '#f97316' : '#fbbf24'} strokeWidth={16} opacity={0.35} />
      <path d="M 145 90 C 220 90, 220 40, 290 40 C 360 40, 350 170, 420 170 C 480 170, 480 90, 560 90" fill="none" stroke="#fde68a" strokeWidth={2} className={blocked ? '' : 'nf'} />
      {tubuleDamage && [[230, 60], [300, 42], [360, 120], [440, 165]].map(([x, y], i) => <rect key={i} x={x - 7} y={y - 5} width={14} height={10} rx={2} fill={t === 'atn' ? '#78350f' : '#c2410c'} />)}
      {t === 'sa' && <text x="300" y="20" textAnchor="middle" fontSize="11" fill="#fdba74">cytokines · microvascular shunting · tubular stress</text>}
      {t === 'atn' && <text x="300" y="20" textAnchor="middle" fontSize="11" fill="#fdba74">sloughed cells form casts; filtrate leaks back</text>}
      {lowFlow && <text x="60" y="40" textAnchor="middle" fontSize="11" fill="#fca5a5">low perfusion pressure</text>}
      {lowFlow && [200, 330, 470].map((x) => <path key={x} d={`M ${x} ${x === 330 ? 120 : 70} l 0 30`} stroke="#60a5fa" strokeWidth={2} />)}
      {lowFlow && <text x="330" y="196" textAnchor="middle" fontSize="11" fill="#93c5fd">avid Na⁺ and water reabsorption</text>}
      {blocked && <g><rect x="540" y="70" width="12" height="40" fill="#f43f5e" /><text x="546" y="130" textAnchor="middle" fontSize="11" fill="#fda4af">obstruction</text></g>}
    </svg>
  );
}

export default function KidneyLesson() {
  const [t, setT] = useState<Type>('prerenal');
  const [gfrPct, setGfrPct] = useState(15);
  const [fluid, setFluid] = useState(0);
  const [baseCr, setBaseCr] = useState(0.9);
  const [weight, setWeight] = useState(70);
  const course = useMemo(() => creatinineCourse({ weightKg: weight, baseCr, baseGfr: 100, newGfrPct: gfrPct, hours: 96, fluidL: fluid }), [gfrPct, fluid, baseCr, weight]);
  const noFluid = useMemo(() => creatinineCourse({ weightKg: weight, baseCr, baseGfr: 100, newGfrPct: gfrPct, hours: 96 }), [gfrPct, baseCr, weight]);
  const firstStage1 = course.find((p) => p.cr >= baseCr * 1.5 || p.cr - baseCr >= 0.3);
  const yMax = Math.max(4, baseCr * 4.2, ...course.map((p) => p.cr)) * 1.05;
  const info = TYPES[t];
  return (
    <div className="space-y-10">
      <Section title="Creatinine is a late, diluted messenger" kicker="Core idea">
        <p className="text-muted-foreground">When GFR falls, creatinine does not jump. It accumulates slowly in total body water at the rate it is produced. By the time it crosses a threshold, GFR may have been low for a day. Fluid loading dilutes it further.</p>
      </Section>

      <Section title="Creatinine kinetics simulator" kicker="Interactive">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
          <div className="panel space-y-3 p-4">
            <Slider label="GFR after injury" unit="% of baseline" min={0} max={100} value={gfrPct} onChange={setGfrPct} />
            <Slider label="Positive fluid balance" unit="L" min={0} max={10} step={0.5} value={fluid} onChange={setFluid} />
            <Slider label="Baseline creatinine" unit="mg/dL" min={0.3} max={2} step={0.1} value={baseCr} onChange={setBaseCr} hint="Lower in children, frail elderly and low muscle mass" />
            <Slider label="Weight" unit="kg" min={10} max={120} value={weight} onChange={setWeight} />
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Hours to KDIGO stage 1" value={firstStage1 ? String(firstStage1.h) : '>96'} tone={firstStage1 && firstStage1.h > 12 ? 'warn' : 'default'} hint="GFR was already low the whole time" />
              <Stat label="Creatinine at 48 h" value={fmt(course[48].cr, 2)} unit="mg/dL" />
            </div>
          </div>
          <div className="panel p-3">
            <LineChart
              series={[
                { name: 'Measured creatinine', color: '#fbbf24', points: course.map((p) => ({ x: p.h, y: p.cr })) },
                ...(fluid > 0 ? [{ name: 'Without fluid dilution', color: '#94a3b8', points: noFluid.map((p) => ({ x: p.h, y: p.cr })), dashed: true }] : []),
              ]}
              xDomain={[0, 96]} yDomain={[0, yMax]} xLabel="Hours after injury" yLabel="Creatinine (mg/dL)" height={260}
              bands={[
                { y0: baseCr * 1.5, y1: baseCr * 2, color: 'rgba(251,191,36,.08)', label: 'stage 1' },
                { y0: baseCr * 2, y1: baseCr * 3, color: 'rgba(251,146,60,.1)', label: 'stage 2' },
                { y0: Math.min(baseCr * 3, 4), y1: yMax, color: 'rgba(244,63,94,.1)', label: 'stage 3' },
              ]}
              vlines={firstStage1 ? [{ x: firstStage1.h, color: '#fbbf24', label: 'AKI detected' }] : []}
            />
            <p className="px-2 text-xs text-muted-foreground">One-compartment model (total body water ≈ 60% of weight, constant production). Real creatinine production falls in critical illness, which delays detection further. <Cite ids={['kgfr']} /></p>
          </div>
        </div>
      </Section>

      <Section title="Where is the injury?" kicker="Mechanism explorer">
        <Segmented size="sm" value={t} onChange={setT} options={(Object.keys(TYPES) as Type[]).map((k) => ({ value: k, label: TYPES[k].label }))} />
        <div className="panel p-2"><Nephron t={t} /></div>
        <div className="grid gap-4 md:grid-cols-[1.3fr_1fr]">
          <p className="text-sm text-muted-foreground">{info.text}</p>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Urine Na" value={info.una} unit="mmol/L" />
            <Stat label="FENa" value={info.fena} />
            <Stat label="Sediment" value={info.sed} />
            <Stat label="Renal blood flow" value={info.flow} />
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Callout kind="trap">Kidney perfusion pressure is MAP minus CVP (or intra-abdominal pressure if higher). Pushing fluid until CVP is 18 can lower renal perfusion while raising MAP. <Cite ids={['mullens']} /></Callout>
          <Callout kind="evidence">Sepsis-associated AKI is defined by KDIGO criteria within 7 days of sepsis onset. It is common, often occurs with preserved renal blood flow, and is not a single disease. <Cite ids={['saaki']} /></Callout>
          <Callout kind="trap" title="Hepatorenal syndrome is a diagnosis of cirrhosis">HRS-AKI applies to advanced liver disease without shock, nephrotoxins or structural kidney damage. AKI in cardiogenic shock with a high AST is cardiorenal and hypoperfusion-related, not HRS. <Cite ids={['hrsaki', 'cardiorenal']} /></Callout>
          <Callout kind="kids">Normal creatinine is age-dependent and low in small children: a "normal adult" value of 0.8 mg/dL can be double a toddler's baseline. KDIGO 2012 adds eGFR &lt;35 mL/min/1.73 m² as stage 3 in patients under 18.</Callout>
        </div>
      </Section>

      <Section title="Stage it" kicker="Calculators">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="panel p-4"><div className="mb-2 font-semibold">KDIGO 2012 stage</div><KdigoCalc /></div>
          <div className="panel p-4"><div className="mb-2 font-semibold">FENa / FEUrea</div><UrineIndexCalc /></div>
        </div>
        <Callout kind="evidence" title="KDIGO 2026 draft">
          <p>A public-review draft of the KDIGO AKI/AKD guideline (March 2026) keeps the creatinine and urine output criteria but labels them separately (C1–C3, U1–U3), adds biomarker staging, uses ideal body weight for urine output, and separates transient (≤48 h) from persistent AKI and acute kidney disease (up to 3 months). The final version was not yet published when this page was written, so the 2012 staging remains the reference here.</p>
          <Cite ids={['kdigo2026', 'kdigo2012']} />
        </Callout>
      </Section>

      <div className={cn('grid gap-4 md:grid-cols-2')}>
        <MiniCheck id="k1" />
        <MiniCheck id="k2" />
        <MiniCheck id="k3" />
        <MiniCheck id="k4" />
      </div>
    </div>
  );
}
