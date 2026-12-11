import { useMemo, useState } from 'react';
import { Callout, Cite, MiniCheck, Section, Segmented, Slider, Stat } from '@/components/kit';
import { LineChart } from '@/components/viz/LineChart';
import { pvLoopPath, starlingCurve, edpvr } from '@/lib/models';
import { useLoop } from '@/lib/useAnim';
import { fmt } from '@/lib/utils';

const BASE = { edv: 125, ees: 3, ea: 1.8, stiff: 0.022 };
const PRESETS = {
  normal: { label: 'Normal', ...BASE },
  hfref: { label: 'Large MI (low Ees)', edv: 175, ees: 1.0, ea: 2.2, stiff: 0.02 },
  hfpef: { label: 'Stiff ventricle', edv: 110, ees: 3.2, ea: 2.2, stiff: 0.04 },
  hypovol: { label: 'Hypovolemia', edv: 70, ees: 3.4, ea: 2.4, stiff: 0.022 },
  sepsis: { label: 'Vasoplegia', edv: 115, ees: 2.4, ea: 0.9, stiff: 0.022 },
} as const;
type P = keyof typeof PRESETS;

const SCAI = [
  { s: 'A', name: 'At risk', d: 'Large MI or acute HF without hypoperfusion. Normal lactate, warm extremities.' },
  { s: 'B', name: 'Beginning', d: 'Relative hypotension or tachycardia, perfusion still preserved.' },
  { s: 'C', name: 'Classic', d: 'Hypoperfusion needing intervention beyond volume: vasopressor, inotrope or mechanical support. Lactate ≥2.' },
  { s: 'D', name: 'Deteriorating', d: 'Fails to stabilize or worsens despite initial support; escalating drugs or devices.' },
  { s: 'E', name: 'Extremis', d: 'Refractory collapse, ongoing CPR or multiple devices.' },
];

export default function HeartLesson() {
  const [p, setP] = useState<{ edv: number; ees: number; ea: number; stiff: number }>({ ...BASE });
  const [preset, setPreset] = useState<P>('normal');
  const loop = useMemo(() => pvLoopPath(p), [p]);
  const ref = useMemo(() => pvLoopPath(BASE), []);
  const star = useMemo(() => starlingCurve({ ees: p.ees, ea: p.ea, stiff: p.stiff }), [p.ees, p.ea, p.stiff]);
  const starNormal = useMemo(() => starlingCurve({ ees: BASE.ees, ea: BASE.ea, stiff: BASE.stiff }), []);
  const phase = useLoop(1100);
  const dot = loop.pts[Math.floor(phase * loop.pts.length) % loop.pts.length];
  const espvr = [{ x: loop.v0, y: 0 }, { x: 200, y: p.ees * (200 - loop.v0) }];
  const edCurve = Array.from({ length: 50 }, (_, i) => { const v = 20 + i * 4.5; return { x: v, y: edpvr(v, p.stiff) }; });
  const eaLine = [{ x: loop.esv, y: loop.esp }, { x: loop.edv, y: 0 }];
  const co = (loop.sv * 80) / 1000;
  const set = (k: keyof typeof p) => (x: number) => setP((s) => ({ ...s, [k]: x }));

  // passive leg raise: +~250 mL to EDV equivalent (~+20 mL EDV here)
  const plr = useMemo(() => {
    const after = pvLoopPath({ ...p, edv: p.edv + 20 });
    return { delta: (after.sv - loop.sv) / loop.sv, edpAfter: after.edp };
  }, [p, loop.sv]);

  return (
    <div className="space-y-10">
      <Section title="Four numbers describe any beat" kicker="Core idea">
        <p className="text-muted-foreground">Preload (end-diastolic volume), contractility (the slope of the end-systolic pressure-volume line, Ees), afterload (arterial elastance, Ea ≈ end-systolic pressure ÷ stroke volume), and diastolic stiffness. Change one and the loop shows you exactly what happens to stroke volume and filling pressure.</p>
      </Section>

      <Section title="Pressure-volume loop lab" kicker="Interactive">
        <Segmented size="sm" value={preset} onChange={(k) => { setPreset(k); const { label: _l, ...rest } = PRESETS[k]; void _l; setP(rest); }} options={(Object.keys(PRESETS) as P[]).map((k) => ({ value: k, label: PRESETS[k].label }))} />
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="panel p-3">
            <LineChart
              ariaLabel="Pressure-volume loop"
              series={[
                { name: 'Normal loop', color: '#475569', points: ref.pts.map(([x, y]) => ({ x, y })), dashed: true, width: 1.5 },
                { name: 'ESPVR (contractility)', color: '#fb7185', points: espvr, width: 1.3, dashed: true },
                { name: 'EDPVR (stiffness)', color: '#fbbf24', points: edCurve, width: 1.3, dashed: true },
                { name: 'Ea (afterload)', color: '#a78bfa', points: eaLine, width: 1.3, dashed: true },
                { name: 'Current loop', color: '#38bdf8', points: [...loop.pts.map(([x, y]) => ({ x, y })), { x: loop.pts[0][0], y: loop.pts[0][1] }], width: 3 },
              ]}
              xDomain={[0, 240]} yDomain={[0, 180]} xLabel="LV volume (mL)" yLabel="LV pressure (mmHg)" height={300}
              dots={dot ? [{ x: dot[0], y: dot[1], color: '#f8fafc', r: 5 }] : []}
            />
          </div>
          <div className="space-y-3">
            <div className="panel space-y-3 p-4">
              <Slider label="Preload (EDV)" unit="mL" min={50} max={240} value={p.edv} onChange={set('edv')} />
              <Slider label="Contractility (Ees)" unit="mmHg/mL" min={0.5} max={5} step={0.1} value={p.ees} onChange={set('ees')} />
              <Slider label="Afterload (Ea)" unit="mmHg/mL" min={0.6} max={4} step={0.1} value={p.ea} onChange={set('ea')} />
              <Slider label="Diastolic stiffness" min={0.012} max={0.045} step={0.001} value={p.stiff} onChange={set('stiff')} format={(x) => (x < 0.026 ? 'normal' : x < 0.035 ? 'stiff' : 'very stiff')} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="SV" value={fmt(loop.sv, 0)} unit="mL" tone={loop.sv < 40 ? 'bad' : loop.sv < 55 ? 'warn' : 'good'} />
              <Stat label="EF" value={fmt(loop.ef * 100, 0)} unit="%" tone={loop.ef < 0.4 ? 'bad' : loop.ef < 0.5 ? 'warn' : 'good'} />
              <Stat label="EDP" value={fmt(loop.edp, 0)} unit="mmHg" tone={loop.edp > 20 ? 'bad' : loop.edp > 14 ? 'warn' : 'good'} />
              <Stat label="ESP" value={fmt(loop.esp, 0)} unit="mmHg" />
              <Stat label="CO @80/min" value={fmt(co, 1)} unit="L/min" tone={co < 3 ? 'bad' : 'default'} />
              <Stat label="ESV" value={fmt(loop.esv, 0)} unit="mL" />
            </div>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <Callout kind="pearl" title="Low contractility">ESV rises, SV falls. The ventricle dilates to recover SV, so EDP climbs: pulmonary edema follows pump failure.</Callout>
          <Callout kind="pearl" title="High afterload">A steeper Ea line means a smaller loop. A failing heart is far more afterload-sensitive than a normal one, which is why too much vasopressor can drop cardiac output in cardiogenic shock.</Callout>
          <Callout kind="pearl" title="Stiff ventricle">Same volume, higher pressure. Small volume changes swing EDP from dry to flooded, which explains flash pulmonary edema with a normal EF.</Callout>
        </div>
      </Section>

      <Section title="Frank–Starling and fluid responsiveness" kicker="Interactive">
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="panel p-3">
            <LineChart
              series={[
                { name: 'Normal heart', color: '#475569', points: starNormal.map((d) => ({ x: d.edp, y: d.sv })), dashed: true },
                { name: 'Current heart', color: '#fb7185', points: star.map((d) => ({ x: d.edp, y: d.sv })) },
              ]}
              xDomain={[0, 35]} yDomain={[0, 130]} xLabel="End-diastolic pressure (mmHg)" yLabel="Stroke volume (mL)"
              dots={[{ x: Math.min(loop.edp, 35), y: loop.sv, color: '#38bdf8', pulse: true, label: 'now' }]}
              bands={[{ y0: 0, y1: 130, color: 'transparent' }]}
            />
          </div>
          <div className="space-y-3">
            <div className={`rounded-xl border p-4 ${plr.delta >= 0.1 ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-rose-500/50 bg-rose-500/10'}`}>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Passive leg raise (≈300 mL autotransfusion)</div>
              <div className="num mt-1 text-3xl font-bold">{plr.delta >= 0 ? '+' : ''}{fmt(plr.delta * 100, 0)}% SV</div>
              <div className="text-sm">{plr.delta >= 0.1 ? 'Fluid responsive: on the steep part of the curve.' : `Not fluid responsive: on the flat part. More volume mainly raises EDP (to ~${fmt(plr.edpAfter, 0)} mmHg).`}</div>
            </div>
            <Callout kind="evidence">
              <p>Dynamic tests (passive leg raise, stroke volume or pulse pressure variation) predict fluid responsiveness better than static pressures such as CVP.</p>
              <Cite ids={['ssc2026', 'ssc2021']} />
            </Callout>
            <Callout kind="trap">Fluid responsive does not mean fluid needed. Healthy people are fluid responsive too. Give fluid when there is hypoperfusion AND a likely response.</Callout>
          </div>
        </div>
      </Section>

      <Section title="Perfusion pressure: the forgotten half" kicker="Organ crosstalk">
        <div className="panel grid gap-4 p-4 sm:grid-cols-3">
          <div className="sm:col-span-2 text-sm text-muted-foreground">
            <p>Blood flows through an organ because of the pressure difference across it. For the kidney and liver, the outflow pressure is central venous pressure. A MAP of 65 with a CVP of 20 leaves only 45 mmHg of driving pressure.</p>
            <p className="mt-2">In acute heart failure, rising CVP predicted worsening renal function better than falling cardiac output. Venous congestion injures kidney and liver on its own.</p>
            <Cite ids={['mullens', 'cardiorenal']} />
          </div>
          <div className="rounded-lg bg-secondary/60 p-3 text-center">
            <div className="text-xs text-muted-foreground">Renal perfusion pressure</div>
            <div className="num text-2xl font-bold">MAP − CVP</div>
          </div>
        </div>
      </Section>

      <Section title="Cardiogenic shock: SCAI SHOCK stages" kicker="Staging">
        <div className="grid gap-2 sm:grid-cols-5">
          {SCAI.map((s, i) => (
            <div key={s.s} className="panel p-3" style={{ borderColor: `hsl(${40 - i * 12} 85% ${55 - i * 4}% / .6)` }}>
              <div className="num text-2xl font-bold" style={{ color: `hsl(${40 - i * 12} 85% ${60 - i * 4}%)` }}>{s.s}</div>
              <div className="font-semibold">{s.name}</div>
              <div className="mt-1 text-xs text-muted-foreground">{s.d}</div>
            </div>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Callout kind="evidence">
            <p>IABP-SHOCK II: intra-aortic balloon pump did not reduce 30-day mortality in infarct-related shock. DanGer Shock (2024): a microaxial flow pump in STEMI-related shock reduced 180-day mortality (45.8% vs 58.5%) but tripled serious device complications and raised dialysis use.</p>
            <Cite ids={['iabp', 'danger']} />
          </Callout>
          <Callout kind="pearl">Early revascularization of the culprit artery is the cause-directed treatment for infarct-related shock. Drugs and devices buy time; opening the artery treats the problem.</Callout>
        </div>
        <Cite ids={['scai']} />
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <MiniCheck id="h1" />
        <MiniCheck id="h2" />
        <MiniCheck id="h3" />
        <MiniCheck id="h4" />
      </div>
    </div>
  );
}
