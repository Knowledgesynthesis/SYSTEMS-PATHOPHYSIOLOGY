import { useMemo, useState } from 'react';
import { Play, RotateCcw, FastForward, Undo2 } from 'lucide-react';
import { Callout, Segmented, Slider, Stat } from '@/components/kit';
import { LineChart } from '@/components/viz/LineChart';
import { OrganRing } from '@/components/viz/Gauge';
import { ORGAN_COLORS } from '@/components/calculators';
import { apply, derive, initial, step, type ScenarioId, type SimState } from '@/lib/cascade';
import { useLoop } from '@/lib/useAnim';
import { cn, fmt } from '@/lib/utils';

const SCEN: Record<ScenarioId, { label: string; story: string }> = {
  septic: { label: 'Septic shock', story: '58-year-old with pneumonia: fever, RR 30, MAP 63, lactate 3. Infection is still growing.' },
  cardiogenic: { label: 'Cardiogenic shock', story: '64-year-old, anterior STEMI 3 hours ago: cool, clammy, crackles, MAP about 70 on arrival.' },
  hemorrhagic: { label: 'Hemorrhagic shock', story: '30-year-old after a motorcycle crash: splenic laceration, still bleeding, HR 120.' },
};

type Node = { id: string; label: string; x: number; y: number; organ?: string };
const NODES: Node[] = [
  { id: 'trigger', label: 'Trigger', x: 300, y: 40 },
  { id: 'heart', label: 'Heart', x: 160, y: 120, organ: 'Cardiovascular' },
  { id: 'vessels', label: 'Vessels', x: 440, y: 120, organ: 'Cardiovascular' },
  { id: 'lung', label: 'Lung', x: 80, y: 230, organ: 'Respiratory' },
  { id: 'blood', label: 'Clotting', x: 520, y: 230, organ: 'Hemostasis' },
  { id: 'kidney', label: 'Kidney', x: 190, y: 330, organ: 'Kidney' },
  { id: 'liver', label: 'Liver', x: 410, y: 330, organ: 'Liver' },
  { id: 'brain', label: 'Brain', x: 300, y: 230, organ: 'Brain' },
];

function edges(s: SimState, d: ReturnType<typeof derive>) {
  const h = d.hemo;
  const e: { a: string; b: string; w: number; why: string }[] = [];
  const add = (a: string, b: string, w: number, why: string) => w > 0.05 && e.push({ a, b, w: Math.min(1, w), why });
  if (s.scenario === 'septic') { add('trigger', 'vessels', s.inflammation, 'cytokines → vasoplegia, leak'); add('trigger', 'blood', s.inflammation * 0.8, 'tissue factor → microthrombi'); add('trigger', 'lung', s.inflammation * 0.7, 'inflammatory lung injury'); }
  if (s.scenario === 'cardiogenic') add('trigger', 'heart', 1 - s.contractility, 'ischemic myocardium');
  if (s.scenario === 'hemorrhagic') { add('trigger', 'vessels', 1 - s.volume, 'blood loss'); add('trigger', 'blood', s.coagDilution + (s.actions.hemorrhageControl ? 0 : 0.4), 'consumption + dilution'); }
  add('heart', 'kidney', (65 - d.rpp) / 30, 'low perfusion pressure (MAP − CVP)');
  add('vessels', 'kidney', (65 - h.map) / 25, 'low MAP');
  add('heart', 'lung', (h.pcwp - 16) / 10, 'high left filling pressure → pulmonary edema');
  add('heart', 'liver', (h.cvp - 10) / 8 + (2.2 - h.ci) / 1.5, 'congestion + low flow → hypoxic hepatitis');
  add('vessels', 'brain', (65 - h.map) / 20, 'cerebral hypoperfusion');
  add('lung', 'brain', (90 - d.sao2) / 15, 'hypoxemia');
  add('lung', 'heart', (90 - d.sao2) / 15, 'hypoxemia lowers O₂ content');
  add('blood', 'kidney', (150 - s.plt) / 150, 'microthrombi');
  add('kidney', 'lung', (s.crystalloidL - 3) / 6 + (1 - d.uo / 0.5) * 0.3 * (s.crystalloidL > 2 ? 1 : 0), 'oliguria + fluid overload');
  add('liver', 'blood', (s.inr - 1.3) / 1.2, 'low clotting factor synthesis');
  return e;
}

function Network({ s, d }: { s: SimState; d: ReturnType<typeof derive> }) {
  const es = edges(s, d);
  const pos = Object.fromEntries(NODES.map((n) => [n.id, n]));
  const organs = d.sofa.organs as Record<string, { pts: number }>;
  const [hover, setHover] = useState<number | null>(null);
  const phase = useLoop(1500);
  return (
    <div>
      <svg viewBox="0 0 600 380" className="w-full" role="img" aria-label="Organ interaction network">
        {es.map((e, i) => {
          const a = pos[e.a], b = pos[e.b];
          const t = phase;
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className="cursor-help">
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#f43f5e" strokeOpacity={0.25 + 0.6 * e.w} strokeWidth={1.5 + 5 * e.w} />
              <circle cx={a.x + (b.x - a.x) * t} cy={a.y + (b.y - a.y) * t} r={2 + 3 * e.w} fill="#fecdd3" />
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={16} />
            </g>
          );
        })}
        {NODES.map((n) => {
          const pts = n.organ ? organs[n.organ]?.pts ?? 0 : s.scenario === 'septic' ? Math.round(s.infection * 4) : 0;
          const col = n.organ ? ORGAN_COLORS[n.organ] : '#94a3b8';
          return (
            <g key={n.id}>
              <circle cx={n.x} cy={n.y} r={30} fill="hsl(var(--card))" stroke={col} strokeWidth={2} />
              <circle cx={n.x} cy={n.y} r={30} fill={pts >= 3 ? '#f43f5e' : pts >= 2 ? '#f97316' : pts >= 1 ? '#facc15' : col} opacity={pts ? 0.18 + pts * 0.12 : 0.08} />
              <text x={n.x} y={n.y + 2} textAnchor="middle" fontSize={12} fontWeight={600} className="fill-foreground">{n.label}</text>
              {n.organ && <text x={n.x} y={n.y + 16} textAnchor="middle" fontSize={10} className="fill-muted-foreground">{pts} pt</text>}
            </g>
          );
        })}
      </svg>
      <div className="min-h-[2.5rem] px-2 text-xs text-muted-foreground">
        {hover !== null && es[hover] ? <span><b className="text-foreground">{pos[es[hover].a].label} → {pos[es[hover].b].label}:</b> {es[hover].why}</span> : es.length ? <span>Active links: {es.slice(0, 4).map((e) => `${pos[e.a].label} → ${pos[e.b].label}`).join(' · ')}{es.length > 4 ? ` · +${es.length - 4} more` : ''}. Hover or tap a line for the reason.</span> : 'No organ is dragging another down.'}
      </div>
    </div>
  );
}

export default function CascadeLab() {
  const [scen, setScen] = useState<ScenarioId>('septic');
  const [hist, setHist] = useState<SimState[]>([initial('septic')]);
  const s = hist[hist.length - 1];
  const d = useMemo(() => derive(s), [s]);
  const series = useMemo(() => hist.map((h) => ({ t: h.t, d: derive(h), s: h })), [hist]);
  const act = (a: string, v?: number) => setHist((hs) => {
    const last = hs[hs.length - 1];
    let next = apply(last, a, v);
    // Slider drags: keep a single norepinephrine entry per hour
    if (a === 'ne') {
      const prevLog = last.log[last.log.length - 1];
      if (prevLog && prevLog.t === last.t && prevLog.text.startsWith('Norepinephrine set')) next = { ...next, log: [...last.log.slice(0, -1), next.log[next.log.length - 1]] };
    }
    return [...hs.slice(0, -1), next];
  });
  const run = (hours: number) => setHist((hs) => { let cur = hs[hs.length - 1]; const out = [...hs]; for (let i = 0; i < hours; i++) { cur = step(cur); out.push(cur); } return out; });
  const reset = (id: ScenarioId) => { setScen(id); setHist([initial(id)]); };
  const h = d.hemo;
  const tMax = Math.max(12, s.t);
  const pts = (f: (x: (typeof series)[number]) => number) => series.map((x) => ({ x: x.t, y: f(x) }));
  const a = s.actions;
  const done = s.t >= 48;
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">Simulator</div>
        <h1 className="text-3xl font-bold">Multi-organ cascade lab</h1>
        <p className="max-w-3xl text-muted-foreground">Treat a patient hour by hour and watch one failing organ pull down the next. Try the wrong thing on purpose: give 6 L of fluid in cardiogenic shock, or crystalloid alone in hemorrhage, and see which organs pay.</p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented value={scen} onChange={reset} options={(Object.keys(SCEN) as ScenarioId[]).map((k) => ({ value: k, label: SCEN[k].label }))} />
        <span className="text-sm text-muted-foreground">{SCEN[scen].story}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="panel space-y-4 p-4">
          <div className="flex items-baseline justify-between"><div className="font-semibold">Hour {s.t}</div><div className="text-xs text-muted-foreground">{done ? 'End of 48 h' : 'Actions act over the next hour'}</div></div>
          <div className="grid grid-cols-2 gap-2">
            <button className={cn('btn-outline text-sm', a.antibiotics && 'border-emerald-500/60 text-emerald-300')} onClick={() => act('antibiotics')} disabled={a.antibiotics}>Antimicrobials</button>
            <button className={cn('btn-outline text-sm', a.sourceControl && 'border-emerald-500/60 text-emerald-300')} onClick={() => act('source')} disabled={a.sourceControl}>Source control</button>
            <button className="btn-outline text-sm" onClick={() => act('fluid')}>Fluid 500 mL</button>
            <button className="btn-outline text-sm" onClick={() => act('blood')}>Blood products</button>
            <button className={cn('btn-outline text-sm', a.hemorrhageControl && 'border-emerald-500/60 text-emerald-300')} onClick={() => act('control')} disabled={a.hemorrhageControl}>Stop bleeding</button>
            <button className={cn('btn-outline text-sm', a.revasc && 'border-emerald-500/60 text-emerald-300')} onClick={() => act('revasc')} disabled={a.revasc}>Open artery (PCI)</button>
            <button className={cn('btn-outline text-sm', a.inotrope && 'border-sky-500/60 text-sky-300')} onClick={() => act('inotrope')}>{a.inotrope ? 'Stop inotrope' : 'Inotrope'}</button>
            <button className={cn('btn-outline text-sm', a.titrate && 'border-sky-500/60 text-sky-300')} onClick={() => act('titrate')}>{a.titrate ? 'NE: fixed dose' : 'NE: titrate to 65'}</button>
            <button className="btn-outline text-sm" disabled={a.intubated} onClick={() => act('intubate', 1)}>Intubate, VT 6</button>
            <button className="btn-outline text-sm" disabled={a.intubated} onClick={() => act('intubate', 0)}>Intubate, VT 10</button>
          </div>
          <Slider label="Norepinephrine" unit="µg/kg/min" min={0} max={1} step={0.02} value={a.ne} onChange={(v) => act('ne', v)} format={(v) => fmt(v, 2)} />
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={done} onClick={() => run(1)}><Play className="h-4 w-4" />1 hour</button>
            <button className="btn-outline flex-1" disabled={done} onClick={() => run(6)}><FastForward className="h-4 w-4" />6 hours</button>
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost flex-1 text-sm" disabled={hist.length < 2} onClick={() => setHist((hs) => hs.slice(0, -1))}><Undo2 className="h-4 w-4" />Back 1 h</button>
            <button className="btn-ghost flex-1 text-sm" onClick={() => reset(scen)}><RotateCcw className="h-4 w-4" />Restart</button>
          </div>
          <div className="text-xs text-muted-foreground">Given so far: {fmt(s.crystalloidL, 1)} L crystalloid, {s.bloodU} blood units</div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            <Stat label="MAP" value={fmt(h.map, 0)} tone={h.map < 65 ? 'bad' : 'good'} />
            <Stat label="HR" value={fmt(h.hr, 0)} tone={h.hr > 120 ? 'warn' : 'default'} />
            <Stat label="Lactate" value={fmt(s.lactate, 1)} tone={s.lactate >= 4 ? 'bad' : s.lactate > 2 ? 'warn' : 'good'} />
            <Stat label="CVP" value={fmt(h.cvp, 0)} tone={h.cvp > 14 ? 'warn' : 'default'} />
            <Stat label="P/F" value={fmt(d.pf, 0)} tone={d.pf < 150 ? 'bad' : d.pf < 300 ? 'warn' : 'default'} />
            <Stat label="Urine" value={fmt(d.uo, 1)} unit="mL/kg/h" tone={d.uo < 0.5 ? 'warn' : 'default'} />
            <Stat label="Creatinine" value={fmt(s.cr, 1)} tone={s.cr >= 2 ? 'bad' : s.cr >= 1.3 ? 'warn' : 'default'} />
            <Stat label="Platelets" value={fmt(s.plt, 0)} tone={s.plt < 100 ? 'warn' : 'default'} />
            <Stat label="INR" value={fmt(s.inr, 2)} tone={s.inr > 1.5 ? 'warn' : 'default'} />
            <Stat label="AST" value={fmt(s.ast, 0)} tone={s.ast > 600 ? 'bad' : s.ast > 100 ? 'warn' : 'default'} />
            <Stat label="Bilirubin" value={fmt(s.bili, 1)} />
            <Stat label="GCS" value={d.gcs} tone={d.gcs < 13 ? 'warn' : 'default'} />
          </div>
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <div className="panel p-2"><Network s={s} d={d} /></div>
            <div className="panel flex flex-col items-center justify-center p-3">
              <OrganRing size={210} total={d.sofa.total} totalLabel="SOFA-2" organs={Object.entries(d.sofa.organs).map(([k, v]) => ({ name: k, pts: (v as { pts: number }).pts, color: ORGAN_COLORS[k] }))} />
              <div className="mt-1 text-center text-xs text-muted-foreground">Scored from the simulated values each hour</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="panel p-2"><div className="px-2 text-sm font-semibold">MAP and CVP</div><LineChart height={170} xDomain={[0, tMax]} yDomain={[0, 110]} hlines={[{ y: 65, color: '#f43f5e' }]} series={[{ name: 'MAP', color: '#fb7185', points: pts((x) => x.d.hemo.map) }, { name: 'CVP', color: '#60a5fa', points: pts((x) => x.d.hemo.cvp) }]} /></div>
        <div className="panel p-2"><div className="px-2 text-sm font-semibold">Lactate</div><LineChart height={170} xDomain={[0, tMax]} yDomain={[0, Math.max(8, ...series.map((x) => x.s.lactate))]} hlines={[{ y: 2, color: '#fbbf24' }]} series={[{ name: 'Lactate', color: '#fbbf24', points: pts((x) => x.s.lactate) }]} /></div>
        <div className="panel p-2"><div className="px-2 text-sm font-semibold">P/F ratio</div><LineChart height={170} xDomain={[0, tMax]} yDomain={[0, 500]} hlines={[{ y: 300, color: '#22d3ee' }, { y: 150, color: '#f43f5e' }]} series={[{ name: 'P/F', color: '#22d3ee', points: pts((x) => x.d.pf) }]} /></div>
        <div className="panel p-2"><div className="px-2 text-sm font-semibold">Creatinine and platelets/100</div><LineChart height={170} xDomain={[0, tMax]} yDomain={[0, Math.max(3, ...series.map((x) => x.s.cr))]} series={[{ name: 'Creatinine', color: '#fbbf24', points: pts((x) => x.s.cr) }, { name: 'Platelets/100', color: '#f472b6', points: pts((x) => x.s.plt / 100) }]} /></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="panel max-h-72 overflow-auto p-4">
          <div className="mb-2 font-semibold">Event log</div>
          {s.log.length === 0 ? <p className="text-sm text-muted-foreground">Nothing yet. Choose a first action, then run an hour.</p> : (
            <ol className="space-y-1 text-sm">
              {[...s.log].reverse().map((l, i) => <li key={i} className="flex gap-2"><span className="num w-10 shrink-0 text-muted-foreground">h{l.t}</span><span className={l.kind === 'action' ? 'text-sky-300' : 'text-foreground'}>{l.text}</span></li>)}
            </ol>
          )}
        </div>
        <Callout kind="model">The physiology is a teaching model: a simple circulation with baroreflex, capillary leak, oxygen delivery, creatinine kinetics and organ damage rules tuned to reproduce typical patterns, not to predict a real patient. Trends and directions are meaningful; exact numbers are not.</Callout>
      </div>
    </div>
  );
}
