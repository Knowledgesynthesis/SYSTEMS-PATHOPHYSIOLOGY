import { useMemo, useState } from 'react';
import { Callout, Cite, MiniCheck, NumberField, Section, Segmented, Slider, Stat, Toggle } from '@/components/kit';
import { LineChart } from '@/components/viz/LineChart';
import { OxyIndexCalc } from '@/components/calculators';
import { pbw } from '@/lib/scores';
import { useLoop } from '@/lib/useAnim';
import { clamp, cn, fmt } from '@/lib/utils';

const PHASES = [
  { k: 'normal', label: 'Normal', text: 'Thin barrier, dry alveolus, surfactant keeps it open. Type I cells line it; type II cells make surfactant.' },
  { k: 'exudative', label: 'Exudative (days 1–7)', text: 'Endothelial and epithelial injury let protein-rich fluid flood the alveolus. Neutrophils pour in, hyaline membranes form, surfactant fails and units collapse. Shunt drives hypoxemia.' },
  { k: 'proliferative', label: 'Proliferative (days 7–21)', text: 'Type II cells proliferate to re-line the alveolus, fluid is cleared, fibroblasts appear. Many patients recover function here.' },
  { k: 'fibrotic', label: 'Fibrotic (later)', text: 'In some, collagen deposition stiffens the lung: low compliance, dead space and prolonged ventilation.' },
] as const;
type Phase = (typeof PHASES)[number]['k'];

function Alveolus({ phase }: { phase: Phase }) {
  const flood = phase === 'exudative' ? 1 : phase === 'proliferative' ? 0.35 : 0;
  const fib = phase === 'fibrotic';
  return (
    <svg viewBox="0 0 320 220" className="w-full max-w-md" role="img" aria-label={`Alveolus, ${phase} phase`}>
      <circle cx="160" cy="105" r="80" fill="#0ea5e9" opacity={0.12} stroke={fib ? '#a3a3a3' : '#7dd3fc'} strokeWidth={fib ? 9 : 3} style={{ transition: 'all .6s' }} />
      {/* fluid */}
      <clipPath id="alv"><circle cx="160" cy="105" r="78" /></clipPath>
      <rect clipPath="url(#alv)" x="80" y={185 - 160 * flood} width="160" height={160 * flood} fill="#f59e0b" opacity={0.45} style={{ transition: 'all .6s' }} />
      {phase === 'exudative' && <path d="M 100 60 q 60 -30 120 0" stroke="#fde68a" strokeWidth={6} fill="none" opacity={0.9} />}
      {phase === 'exudative' && [120, 150, 190].map((x) => <circle key={x} cx={x} cy={140} r={9} fill="#fef3c7" stroke="#b45309" />)}
      {phase === 'proliferative' && [100, 125, 195, 220].map((x, i) => <rect key={x} x={x - 8} y={i % 2 ? 40 : 160} width={16} height={10} rx={3} fill="#86efac" />)}
      {fib && [0, 1, 2, 3, 4].map((i) => <path key={i} d={`M ${95 + i * 30} 40 q 10 60 -5 130`} stroke="#d4d4d4" strokeWidth={2} fill="none" />)}
      {/* capillary */}
      <path d="M 40 205 q 120 30 240 0" stroke="#ef4444" strokeWidth={14} fill="none" opacity={0.5} />
      <text x="160" y="214" textAnchor="middle" fontSize="10" fill="#fecaca">capillary</text>
      {phase === 'exudative' && [70, 160, 250].map((x) => <path key={x} d={`M ${x} 196 l 0 -18`} stroke="#fbbf24" strokeWidth={2} markerEnd="url(#a2)" />)}
      <defs><marker id="a2" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6z" fill="#fbbf24" /></marker></defs>
      <text x="160" y="16" textAnchor="middle" fontSize="11" className="fill-muted-foreground">{phase === 'exudative' ? 'neutrophils · hyaline membrane · edema' : phase === 'proliferative' ? 'type II cells re-line' : phase === 'fibrotic' ? 'collagen, thick wall' : 'open, dry'}</text>
    </svg>
  );
}

function classify(o: { pf: number; sf: number; useSf: boolean; peep: number; mode: 'imv' | 'niv' | 'hfno' | 'none'; hfnoFlow: number; bilateral: boolean; notCardiac: boolean; within7d: boolean }) {
  const ox = o.useSf ? o.sf : o.pf;
  const base = o.bilateral && o.notCardiac && o.within7d;
  // Berlin: needs PEEP/CPAP >=5, PaO2/FiO2 only
  let berlin = 'Not ARDS';
  if (base && !o.useSf && (o.mode === 'imv' || o.mode === 'niv') && o.peep >= 5) {
    berlin = o.pf <= 100 ? 'Severe' : o.pf <= 200 ? 'Moderate' : o.pf <= 300 ? 'Mild' : 'Not ARDS';
  } else if (o.useSf) berlin = 'Not applicable (Berlin needs PaO2)';
  // Global 2023
  let global = 'Not ARDS';
  if (base) {
    if (o.mode === 'imv') {
      const sev = o.useSf ? (ox <= 148 ? 'Severe' : ox <= 235 ? 'Moderate' : ox <= 315 ? 'Mild' : '') : ox <= 100 ? 'Severe' : ox <= 200 ? 'Moderate' : ox <= 300 ? 'Mild' : '';
      global = sev ? `${sev} (intubated)` : 'Not ARDS';
    } else if ((o.mode === 'niv' && o.peep >= 5) || (o.mode === 'hfno' && o.hfnoFlow >= 30)) {
      global = (o.useSf ? ox <= 315 : ox <= 300) ? 'Non-intubated ARDS' : 'Not ARDS';
    } else if (o.mode === 'none' || o.mode === 'hfno' || o.mode === 'niv') {
      global = (o.useSf ? ox <= 315 : ox <= 300) ? 'Only in resource-limited variant (no PEEP or flow minimum)' : 'Not ARDS';
    }
  }
  return { berlin, global };
}

function Ventilator() {
  const [height, setHeight] = useState(165);
  const [male, setMale] = useState(false);
  const [vtKg, setVtKg] = useState(8);
  const [peep, setPeep] = useState(8);
  const [crs, setCrs] = useState(28);
  const [recruit, setRecruit] = useState(0.5);
  const w = pbw(height, male);
  const vt = vtKg * w;
  const cEff = crs * (1 + 0.4 * recruit * (1 - Math.exp(-Math.max(0, peep - 5) / 5)));
  const dp = vt / cEff;
  const pplat = peep + dp;
  const overd = clamp((pplat - 26) / 14, 0, 1);
  const collapsed = clamp(0.45 * recruit * Math.exp(-Math.max(0, peep - 5) / 6) + 0.12, 0, 1);
  const phase = useLoop(3000);
  const breath = 0.5 - 0.5 * Math.cos(phase * 2 * Math.PI);
  // sigmoid PV curve
  const sig = (p: number) => 2400 / (1 + Math.exp(-(p - 18) / 5.5));
  const pv = Array.from({ length: 45 }, (_, i) => ({ x: i, y: sig(i) }));
  const seg = Array.from({ length: 20 }, (_, i) => { const p = peep + (dp * i) / 19; return { x: p, y: sig(p) }; });
  const N = 60;
  return (
    <div className="space-y-4">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="panel space-y-3 p-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-32"><NumberField label="Height" value={height} unit="cm" onChange={(v) => setHeight(clamp(v || 100, 100, 220))} /></div>
            <Segmented size="sm" value={male ? 'm' : 'f'} onChange={(v) => setMale(v === 'm')} options={[{ value: 'f', label: 'Female' }, { value: 'm', label: 'Male' }]} />
          </div>
          <Slider label="Tidal volume" unit="mL/kg PBW" min={4} max={12} step={0.5} value={vtKg} onChange={setVtKg} />
          <Slider label="PEEP" unit="cmH2O" min={0} max={20} value={peep} onChange={setPeep} />
          <Slider label="Respiratory system compliance" unit="mL/cmH2O" min={10} max={60} value={crs} onChange={setCrs} hint="ARDS lungs are small, not stiff: the aerated 'baby lung' has near-normal specific compliance" />
          <Slider label="Recruitability" min={0} max={1} step={0.05} value={recruit} onChange={setRecruit} format={(x) => (x < 0.3 ? 'low' : x < 0.7 ? 'moderate' : 'high')} />
        </div>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="PBW" value={fmt(w, 1)} unit="kg" />
            <Stat label="Tidal volume" value={fmt(vt, 0)} unit="mL" tone={vtKg > 8 ? 'bad' : vtKg > 6 ? 'warn' : 'good'} />
            <Stat label="Plateau" value={fmt(pplat, 0)} unit="cmH2O" tone={pplat > 30 ? 'bad' : pplat > 27 ? 'warn' : 'good'} />
            <Stat label="Driving P" value={fmt(dp, 0)} unit="cmH2O" tone={dp > 15 ? 'bad' : dp > 13 ? 'warn' : 'good'} />
          </div>
          <div className="panel p-3">
            <svg viewBox="0 0 600 150" className="w-full" role="img" aria-label="Alveolar units">
              {Array.from({ length: N }).map((_, i) => {
                const col = i % 15, row = Math.floor(i / 15);
                const f = i / N;
                const isCollapsed = f > 1 - collapsed; // dependent units at the bottom-right
                const isOver = !isCollapsed && f < overd * 0.5;
                const r = isCollapsed ? 5 : (12 + (isOver ? 5 : 2) * breath) * (isOver ? 1.1 : 1);
                return <circle key={i} cx={22 + col * 38} cy={22 + row * 36} r={r} fill={isCollapsed ? '#334155' : isOver ? '#f97316' : '#38bdf8'} opacity={isCollapsed ? 0.9 : 0.75} />;
              })}
            </svg>
            <div className="flex flex-wrap gap-3 px-1 text-xs text-muted-foreground">
              <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-sky-400" />aerated</span>
              <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-slate-600" />collapsed ({fmt(collapsed * 100, 0)}%)</span>
              <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange-500" />overdistended</span>
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-3">
          <LineChart series={[{ name: 'Lung PV curve', color: '#475569', points: pv }, { name: 'This breath', color: pplat > 30 ? '#f43f5e' : '#38bdf8', points: seg, width: 6 }]} xDomain={[0, 44]} yDomain={[0, 2500]} xLabel="Airway pressure (cmH2O)" yLabel="Volume (mL)" vlines={[{ x: 30, color: '#f43f5e', label: 'plateau 30' }]} legend={false} />
          <p className="px-2 text-xs text-muted-foreground">Breathe on the steep middle: PEEP lifts the start off the collapse zone; a small VT keeps the top below the overdistension bend.</p>
        </div>
        <div className={cn('rounded-xl border p-4 text-sm', pplat > 30 || dp > 15 ? 'border-rose-500/50 bg-rose-500/10' : 'border-emerald-500/40 bg-emerald-500/5')}>
          <div className="mb-1 font-semibold">{pplat > 30 || dp > 15 ? 'Injurious settings' : 'Lung-protective'}</div>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Target VT 4–8 mL/kg PBW (start 6) and plateau ≤30 cmH2O. <Cite ids={['arma']} /></li>
            <li>Driving pressure (plateau − PEEP) above about 15 cmH2O was associated with higher mortality. <Cite ids={['amato']} /></li>
            <li>Higher PEEP without prolonged recruitment maneuvers in moderate–severe ARDS (conditional). <Cite ids={['ats2024']} /></li>
          </ul>
        </div>
      </div>
      <Callout kind="model">Compliance, recruitment and the PV curve are simplified for teaching. Real plateau pressure is measured with an inspiratory hold.</Callout>
    </div>
  );
}

export default function LungLesson() {
  const [phase, setPhase] = useState<Phase>('exudative');
  const [d, setD] = useState({ pf: 160, sf: 200, useSf: false, peep: 8, mode: 'imv' as 'imv' | 'niv' | 'hfno' | 'none', hfnoFlow: 40, bilateral: true, notCardiac: true, within7d: true });
  const cls = useMemo(() => classify(d), [d]);
  return (
    <div className="space-y-10">
      <Section title="ARDS is a leak, then a collapse" kicker="Core idea">
        <Segmented size="sm" value={phase} onChange={setPhase} options={PHASES.map((p) => ({ value: p.k, label: p.label }))} />
        <div className="grid items-center gap-4 md:grid-cols-[1fr_1.2fr]">
          <div className="panel flex justify-center p-2"><Alveolus phase={phase} /></div>
          <p className="text-muted-foreground">{PHASES.find((p) => p.k === phase)?.text} Causes are direct (pneumonia, aspiration, inhalation) or indirect (sepsis, pancreatitis, trauma, transfusion).</p>
        </div>
      </Section>

      <Section title="Does this patient meet ARDS? Berlin vs the 2023 global definition" kicker="Interactive classifier">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div className="panel space-y-3 p-4">
            <Segmented size="sm" value={d.mode} onChange={(m) => setD({ ...d, mode: m })} options={[{ value: 'imv', label: 'Intubated' }, { value: 'niv', label: 'NIV / CPAP' }, { value: 'hfno', label: 'High-flow' }, { value: 'none', label: 'Mask / none' }]} />
            <Segmented size="sm" value={d.useSf ? 'sf' : 'pf'} onChange={(v) => setD({ ...d, useSf: v === 'sf' })} options={[{ value: 'pf', label: 'Use PaO2/FiO2' }, { value: 'sf', label: 'Use SpO2/FiO2' }]} />
            {d.useSf ? <Slider label="SpO2/FiO2 (SpO2 ≤97%)" min={80} max={480} value={d.sf} onChange={(v) => setD({ ...d, sf: v })} /> : <Slider label="PaO2/FiO2" unit="mmHg" min={40} max={450} value={d.pf} onChange={(v) => setD({ ...d, pf: v })} />}
            {(d.mode === 'imv' || d.mode === 'niv') && <Slider label="PEEP / CPAP" unit="cmH2O" min={0} max={18} value={d.peep} onChange={(v) => setD({ ...d, peep: v })} />}
            {d.mode === 'hfno' && <Slider label="High-flow rate" unit="L/min" min={10} max={60} value={d.hfnoFlow} onChange={(v) => setD({ ...d, hfnoFlow: v })} />}
            <Toggle label="Bilateral opacities (X-ray, CT or ultrasound)" checked={d.bilateral} onChange={(v) => setD({ ...d, bilateral: v })} />
            <Toggle label="Not fully explained by heart failure or overload" checked={d.notCardiac} onChange={(v) => setD({ ...d, notCardiac: v })} />
            <Toggle label="Onset within 1 week of insult" checked={d.within7d} onChange={(v) => setD({ ...d, within7d: v })} />
          </div>
          <div className="space-y-3">
            <div className="panel p-4"><div className="text-xs uppercase tracking-wide text-muted-foreground">Berlin 2012</div><div className="text-xl font-semibold">{cls.berlin}</div><Cite ids={['berlin']} /></div>
            <div className="panel p-4"><div className="text-xs uppercase tracking-wide text-muted-foreground">Global 2023</div><div className="text-xl font-semibold">{cls.global}</div><Cite ids={['globalards']} /></div>
            <Callout kind="pearl">The global definition captures patients on high-flow oxygen (≥30 L/min) and lets SpO2/FiO2 ≤315 stand in for a blood gas, so ARDS can be recognized earlier and where blood gases are scarce.</Callout>
          </div>
        </div>
      </Section>

      <Section title="Ventilator lab" kicker="Interactive">
        <Ventilator />
      </Section>

      <Section title="What changes outcomes" kicker="Evidence">
        <div className="grid gap-3 md:grid-cols-2">
          <Callout kind="evidence" title="Low tidal volume (ARMA 2000)">6 vs 12 mL/kg PBW lowered mortality from 39.8% to 31.0%. Use height, not weight, to set it. <Cite ids={['arma']} /></Callout>
          <Callout kind="evidence" title="Prone positioning (PROSEVA 2013)">P/F &lt;150: ≥16 h/day prone cut 28-day mortality from 32.8% to 16.0%. <Cite ids={['proseva']} /></Callout>
          <Callout kind="evidence" title="ATS 2024 update">Conditional for corticosteroids, VV-ECMO in selected severe ARDS, early neuromuscular blockade in severe ARDS, and higher PEEP without prolonged recruitment maneuvers; strong against prolonged recruitment maneuvers. <Cite ids={['ats2024']} /></Callout>
          <Callout kind="kids" title="Pediatric ARDS (PALICC-2)">Severity by oxygenation index (OI) or saturation index (OSI): OI ≥16 or OSI ≥12 is severe. Excludes perinatal lung disease. Tidal volume 6–8 mL/kg, going lower (to 4–6) if needed to keep plateau ≤28 cmH2O and driving pressure ≤15. <Cite ids={['palicc2']} /></Callout>
        </div>
        <div className="panel p-4"><div className="mb-2 font-semibold">Oxygenation index calculator</div><OxyIndexCalc /></div>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <MiniCheck id="l1" />
        <MiniCheck id="l2" />
        <MiniCheck id="l3" />
        <MiniCheck id="l4" />
        <MiniCheck id="l5" />
      </div>
    </div>
  );
}
