import { useMemo, useState } from 'react';
import { Callout, Cite, MiniCheck, Section, Segmented, Slider, Stat } from '@/components/kit';
import { LineChart } from '@/components/viz/LineChart';
import { oxygen } from '@/lib/models';
import { fmt } from '@/lib/utils';

const PRESETS = {
  normal: { label: 'Healthy', hb: 14, sao2: 98, pao2: 95, co: 5, vo2: 250 },
  anemia: { label: 'Anemia', hb: 6, sao2: 98, pao2: 95, co: 6.5, vo2: 250 },
  hypoxemia: { label: 'Hypoxemia', hb: 14, sao2: 80, pao2: 45, co: 6, vo2: 250 },
  lowflow: { label: 'Low output', hb: 13, sao2: 96, pao2: 85, co: 2.2, vo2: 250 },
  fever: { label: 'Fever + rigors', hb: 12, sao2: 94, pao2: 70, co: 6, vo2: 420 },
} as const;
type P = keyof typeof PRESETS;

function Vessel({ hb, sao2, co }: { hb: number; sao2: number; co: number }) {
  const n = Math.round(4 + hb * 1.3);
  const speed = Math.max(0.6, 8 / Math.max(co, 0.5));
  const light = 25 + ((sao2 - 60) / 40) * 25;
  const color = `hsl(0 78% ${light}%)`; // darker = less saturated
  return (
    <svg viewBox="0 0 600 120" className="w-full" role="img" aria-label="Red cells flowing through a vessel">
      <defs>
        <clipPath id="vessel"><rect x="0" y="22" width="600" height="76" rx="38" /></clipPath>
      </defs>
      <rect x="0" y="22" width="600" height="76" rx="38" fill="hsl(var(--secondary))" />
      <g clipPath="url(#vessel)">
        {Array.from({ length: n }).map((_, i) => {
          const y = 36 + ((i * 37) % 48);
          const delay = -((i * 0.731) % 1) * speed;
          return (
            <g key={i} style={{ animation: `rbc ${speed}s linear infinite`, animationDelay: `${delay}s` }}>
              <ellipse cx={-20} cy={y} rx={13} ry={8} fill={color} stroke="rgba(0,0,0,.35)" />
              <ellipse cx={-20} cy={y} rx={5} ry={3} fill="rgba(0,0,0,.18)" />
            </g>
          );
        })}
      </g>
      <style>{`@keyframes rbc { from { transform: translateX(0) } to { transform: translateX(640px) } } @media (prefers-reduced-motion: reduce){ g[style]{animation:none!important} }`}</style>
      <text x="10" y="14" fontSize="11" className="fill-muted-foreground">Cells = hemoglobin · colour = saturation · speed = cardiac output</text>
    </svg>
  );
}

export default function OxygenLesson() {
  const [preset, setPreset] = useState<P>('normal');
  const [v, setV] = useState<{ hb: number; sao2: number; pao2: number; co: number; vo2: number }>({ ...PRESETS.normal });
  const set = (k: keyof typeof v) => (x: number) => setV((s) => ({ ...s, [k]: x }));
  const r = useMemo(() => oxygen(v.hb, v.sao2, v.pao2, v.co, v.vo2), [v]);

  // DO2-VO2 curve for current demand
  const curve = useMemo(() => {
    const pts: { x: number; y: number }[] = [];
    for (let d = 50; d <= 1400; d += 10) pts.push({ x: d, y: Math.min(v.vo2, d * 0.7) });
    return pts;
  }, [v.vo2]);
  const critical = v.vo2 / 0.7;

  return (
    <div className="space-y-10">
      <Section title="Every organ asks the same question: is enough oxygen arriving?" kicker="Core idea">
        <p className="text-muted-foreground">Oxygen delivery (DO2) is how much oxygen leaves the heart each minute. It is the product of how much oxygen each decilitre of blood carries (CaO2) and how much blood flows (cardiac output). Shock of any cause is a mismatch between delivery and need.</p>
        <div className="panel grid gap-3 p-4 font-mono text-sm sm:grid-cols-2">
          <div><span className="text-primary">CaO2</span> = 1.34 × Hb × SaO2 + 0.003 × PaO2</div>
          <div><span className="text-primary">DO2</span> = CO × CaO2 × 10</div>
          <div><span className="text-primary">O2ER</span> = VO2 / DO2 (normal ≈ 0.25)</div>
          <div><span className="text-primary">SvO2</span> ≈ SaO2 × (1 − O2ER)</div>
        </div>
      </Section>

      <Section title="Oxygen delivery lab" kicker="Interactive">
        <div className="flex flex-wrap items-center gap-2">
          <Segmented size="sm" value={preset} onChange={(p) => { setPreset(p); setV({ ...PRESETS[p] }); }} options={(Object.keys(PRESETS) as P[]).map((k) => ({ value: k, label: PRESETS[k].label }))} />
        </div>
        <div className="panel overflow-hidden p-3"><Vessel hb={v.hb} sao2={v.sao2} co={v.co} /></div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="panel space-y-3 p-4">
            <Slider label="Hemoglobin" unit="g/dL" min={3} max={18} step={0.5} value={v.hb} onChange={set('hb')} />
            <Slider label="SaO2" unit="%" min={60} max={100} value={v.sao2} onChange={set('sao2')} />
            <Slider label="PaO2" unit="mmHg" min={30} max={500} step={5} value={v.pao2} onChange={set('pao2')} hint="Watch how little dissolved O2 adds, even at 500" />
            <Slider label="Cardiac output" unit="L/min" min={1} max={12} step={0.1} value={v.co} onChange={set('co')} />
            <Slider label="O2 demand (VO2)" unit="mL/min" min={150} max={600} step={10} value={v.vo2} onChange={set('vo2')} hint="Fever, shivering, work of breathing and seizures all raise demand" />
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Stat label="CaO2" value={fmt(r.cao2, 1)} unit="mL/dL" hint={`dissolved: ${fmt(r.dissolvedShare * 100, 1)}%`} />
              <Stat label="DO2" value={fmt(r.do2, 0)} unit="mL/min" tone={r.supplyDependent ? 'bad' : r.o2er > 0.4 ? 'warn' : 'good'} />
              <Stat label="Extraction" value={fmt(r.o2er * 100, 0)} unit="%" tone={r.o2er >= 0.69 ? 'bad' : r.o2er > 0.4 ? 'warn' : 'good'} />
              <Stat label="SvO2" value={fmt(r.svo2, 0)} unit="%" tone={r.svo2 < 50 ? 'bad' : r.svo2 < 65 ? 'warn' : 'good'} />
              <Stat label="VO2 achieved" value={fmt(r.vo2Actual, 0)} unit="mL/min" tone={r.supplyDependent ? 'bad' : 'good'} />
              <Stat label="O2 debt" value={fmt(r.deficit, 0)} unit="mL/min" tone={r.deficit > 0 ? 'bad' : 'good'} />
            </div>
            <div className={`rounded-lg border p-3 text-sm ${r.supplyDependent ? 'border-rose-500/50 bg-rose-500/10' : r.o2er > 0.4 ? 'border-amber-500/50 bg-amber-500/10' : 'border-emerald-500/40 bg-emerald-500/5'}`}>
              {r.supplyDependent
                ? 'Below critical DO2: extraction is maxed out, consumption now falls with delivery, and anaerobic lactate accumulates.'
                : r.o2er > 0.4
                  ? 'Compensating: tissues extract more, so venous saturation falls. Lactate is usually still normal here.'
                  : 'Delivery comfortably exceeds demand. Extraction reserve is intact.'}
            </div>
          </div>
        </div>
        <div className="panel p-3">
          <div className="mb-1 px-2 text-sm font-medium">Consumption vs delivery (biphasic curve)</div>
          <LineChart
            series={[{ name: 'VO2', color: '#38bdf8', points: curve }]}
            xDomain={[0, 1400]} yDomain={[0, Math.max(450, v.vo2 + 80)]}
            xLabel="DO2 (mL/min)" yLabel="VO2 (mL/min)"
            vlines={[{ x: critical, color: '#f43f5e', label: `critical DO2 ≈ ${fmt(critical, 0)}` }]}
            dots={[{ x: Math.min(r.do2, 1400), y: r.vo2Actual, color: r.supplyDependent ? '#f43f5e' : '#34d399', pulse: true, label: 'patient' }]}
          />
          <p className="px-2 pt-1 text-xs text-muted-foreground">Right of the red line, consumption is flat (supply-independent). Left of it, consumption falls with delivery. The 70% maximum extraction is a simplification; the real value varies by organ.</p>
        </div>
      </Section>

      <Section title="What to take to the bedside" kicker="Practical">
        <div className="grid gap-3 md:grid-cols-2">
          <Callout kind="pearl">Hemoglobin and cardiac output are the big levers. Raising PaO2 from 100 to 500 mmHg adds about 1.2 mL/dL, the same as roughly 1 g/dL of hemoglobin.</Callout>
          <Callout kind="pearl">Reducing demand is treatment: control fever and rigors, treat seizures, and take over the work of breathing when it is consuming a large share of cardiac output.</Callout>
          <Callout kind="trap" title="Lactate is not only hypoxia">
            <p>In sepsis, lactate also rises from adrenergic (β2) stimulation of aerobic glycolysis and from reduced liver clearance. A falling lactate is reassuring; a high one is not proof of oxygen debt.</p>
            <Cite ids={['lactatepitfalls']} />
          </Callout>
          <Callout kind="evidence">
            <p>ANDROMEDA-SHOCK: targeting capillary refill time was not worse than targeting lactate (28-day mortality 34.9% vs 43.4%, not statistically significant) and used fewer interventions. Capillary refill is a fast, free perfusion check.</p>
            <Cite ids={['andromeda']} />
          </Callout>
        </div>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <MiniCheck id="o1" />
        <MiniCheck id="o2" />
      </div>
      <MiniCheck id="o3" />
    </div>
  );
}
