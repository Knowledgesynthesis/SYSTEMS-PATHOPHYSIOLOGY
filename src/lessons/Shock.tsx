import { useMemo, useState } from 'react';
import { Callout, Cite, MiniCheck, Section, Segmented, Slider, Stat } from '@/components/kit';
import { circuit, CircuitIn } from '@/lib/models';
import { clamp, fmt } from '@/lib/utils';
import { cn } from '@/lib/utils';

type Kind = 'normal' | 'hypovolemic' | 'cardiogenic' | 'distributive' | 'obstructive';
const PRESETS: Record<Kind, CircuitIn & { label: string }> = {
  normal: { label: 'Normal', volume: 1, contractility: 1, tone: 1, obstruction: 0 },
  hypovolemic: { label: 'Hypovolemic', volume: 0.55, contractility: 1, tone: 1.3, obstruction: 0 },
  cardiogenic: { label: 'Cardiogenic', volume: 1.15, contractility: 0.38, tone: 1.35, obstruction: 0 },
  distributive: { label: 'Distributive', volume: 0.85, contractility: 0.95, tone: 0.42, obstruction: 0 },
  obstructive: { label: 'Obstructive', volume: 1, contractility: 1, tone: 1.3, obstruction: 0.62 },
};

function Circuit({ c, r }: { c: CircuitIn; r: ReturnType<typeof circuit> }) {
  const speed = clamp(6 / Math.max(r.co, 0.5), 0.5, 4);
  const tank = clamp(c.volume / 1.4, 0.1, 1);
  const vesselW = clamp(10 / c.tone, 5, 22);
  const pumpScale = 0.75 + 0.3 * clamp(c.contractility, 0.2, 1.2);
  const pressColor = r.map < 65 ? '#f43f5e' : r.map < 75 ? '#f59e0b' : '#34d399';
  return (
    <svg viewBox="0 0 620 300" className="w-full" role="img" aria-label="Circulation diagram">
      <style>{`.flow{stroke-dasharray:8 14;animation:dash ${speed}s linear infinite}`}</style>
      {/* venous return path (bottom) */}
      <path d="M 520 230 C 520 270, 120 270, 110 210" fill="none" stroke="#3b82f6" strokeWidth={14} strokeLinecap="round" opacity={0.35} />
      <path d="M 520 230 C 520 270, 120 270, 110 210" fill="none" stroke="#93c5fd" strokeWidth={3} className="flow" />
      {/* arterial path (top) */}
      <path d="M 200 110 C 260 40, 420 40, 500 110" fill="none" stroke="#ef4444" strokeWidth={vesselW} strokeLinecap="round" opacity={0.45} style={{ transition: 'stroke-width .4s' }} />
      <path d="M 200 110 C 260 40, 420 40, 500 110" fill="none" stroke="#fecaca" strokeWidth={3} className="flow" />
      {/* venous reservoir (tank) */}
      <g transform="translate(55 120)">
        <rect x={0} y={0} width={70} height={90} rx={10} fill="hsl(var(--secondary))" stroke="#60a5fa" />
        <rect x={3} y={3 + 84 * (1 - tank)} width={64} height={84 * tank} rx={8} fill="#3b82f6" opacity={0.7} style={{ transition: 'all .4s' }} />
        <text x={35} y={106} textAnchor="middle" fontSize={11} className="fill-muted-foreground">volume</text>
      </g>
      {/* pump */}
      <g transform={`translate(160 140) scale(${pumpScale})`} style={{ transition: 'transform .4s' }}>
        <path d="M0 -20 C -30 -55, -70 -10, 0 40 C 70 -10, 30 -55, 0 -20 Z" fill="#fb7185" opacity={0.85} />
        <text y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#0f172a">pump</text>
      </g>
      {c.obstruction > 0.05 && (
        <g transform="translate(160 140)">
          <circle r={48 + c.obstruction * 6} fill="none" stroke="#f59e0b" strokeWidth={4 + c.obstruction * 10} opacity={0.6} />
          <text y={-58} textAnchor="middle" fontSize={11} fill="#f59e0b">obstruction</text>
        </g>
      )}
      {/* capillary bed */}
      <g transform="translate(480 110)">
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M 20 ${i * 6} q 30 ${-10 + i * 5} 60 ${10 + i * 6} t 0 ${40}`} fill="none" stroke={c.tone < 0.7 ? '#f97316' : '#fca5a5'} strokeWidth={c.tone < 0.7 ? 4 : 2} opacity={0.8} />
        ))}
        <text x={50} y={-12} textAnchor="middle" fontSize={11} className="fill-muted-foreground">{c.tone < 0.7 ? 'dilated, leaky' : c.tone > 1.2 ? 'clamped down' : 'tissues'}</text>
      </g>
      {/* gauges */}
      <g transform="translate(300 150)">
        <rect x={-70} y={-28} width={140} height={56} rx={10} fill="hsl(var(--card))" stroke={pressColor} />
        <text x={0} y={-8} textAnchor="middle" fontSize={11} className="fill-muted-foreground">MAP</text>
        <text x={0} y={18} textAnchor="middle" fontSize={24} fontWeight={700} fill={pressColor}>{fmt(r.map, 0)}</text>
      </g>
      <text x={330} y={34} textAnchor="middle" fontSize={11} className="fill-muted-foreground">arteries · SVR {fmt(r.svr, 0)}</text>
      <text x={330} y={290} textAnchor="middle" fontSize={11} className="fill-muted-foreground">veins · CVP {fmt(r.cvp, 0)} mmHg</text>
    </svg>
  );
}

const FINGERPRINT: { k: Kind; cvp: string; pcwp: string; co: string; svr: string; svo2: string; clue: string }[] = [
  { k: 'hypovolemic', cvp: '↓', pcwp: '↓', co: '↓', svr: '↑', svo2: '↓', clue: 'Flat neck veins, small hyperdynamic ventricle on echo' },
  { k: 'cardiogenic', cvp: '↑', pcwp: '↑', co: '↓', svr: '↑', svo2: '↓', clue: 'Crackles, poor LV on echo, raised troponin/BNP' },
  { k: 'obstructive', cvp: '↑', pcwp: '↓/=', co: '↓', svr: '↑', svo2: '↓', clue: 'Dilated RV (PE), effusion (tamponade), absent sliding (PTX)' },
  { k: 'distributive', cvp: '↓/=', pcwp: '↓/=', co: '↑/=', svr: '↓', svo2: '↑/=', clue: 'Warm, bounding; may be cold late or with septic cardiomyopathy' },
];

function NameThatShock() {
  const kinds: Exclude<Kind, 'normal'>[] = ['hypovolemic', 'cardiogenic', 'distributive', 'obstructive'];
  const make = () => {
    const k = kinds[Math.floor(Math.random() * kinds.length)];
    const p = PRESETS[k];
    const j = (x: number, s: number) => x * (1 + (Math.random() - 0.5) * s);
    const c: CircuitIn = { volume: j(p.volume, 0.15), contractility: j(p.contractility, 0.2), tone: j(p.tone, 0.15), obstruction: p.obstruction ? j(p.obstruction, 0.2) : 0 };
    return { k, r: circuit(c) };
  };
  const [cur, setCur] = useState(make);
  const [pick, setPick] = useState<Kind | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const r = cur.r;
  return (
    <div className="panel space-y-3 p-4">
      <div className="flex items-center justify-between">
        <div className="font-semibold">Name that shock</div>
        <div className="num text-sm text-muted-foreground">{score.right}/{score.total}</div>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        <Stat label="MAP" value={fmt(r.map, 0)} />
        <Stat label="HR" value={fmt(r.hr, 0)} />
        <Stat label="CVP" value={fmt(r.cvp, 0)} />
        <Stat label="PCWP" value={fmt(r.pcwp, 0)} />
        <Stat label="CI" value={fmt(r.ci, 1)} />
        <Stat label="SvO2" value={fmt(r.svo2, 0)} unit="%" />
      </div>
      <div className="text-xs text-muted-foreground">SVR {fmt(r.svr, 0)} dyn·s/cm⁵</div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {kinds.map((k) => (
          <button key={k} disabled={pick !== null} onClick={() => { setPick(k); setScore((s) => ({ right: s.right + (k === cur.k ? 1 : 0), total: s.total + 1 })); }}
            className={cn('btn-outline capitalize', pick && k === cur.k && 'border-emerald-500 bg-emerald-500/15', pick === k && k !== cur.k && 'border-rose-500 bg-rose-500/15')}>{k}</button>
        ))}
      </div>
      {pick && (
        <div className="fade-up flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>{pick === cur.k ? 'Correct.' : `It was ${cur.k}.`} {FINGERPRINT.find((f) => f.k === cur.k)?.clue}.</span>
          <button className="btn-primary" onClick={() => { setCur(make()); setPick(null); }}>Next patient</button>
        </div>
      )}
    </div>
  );
}

function hemorrhageClass(loss: number) {
  // Approximate ATLS teaching bands
  if (loss < 15) return { cls: 'I', hr: '<100', bp: 'normal', pp: 'normal', uo: '>30 mL/h', mental: 'slightly anxious' };
  if (loss <= 30) return { cls: 'II', hr: '100–120', bp: 'normal', pp: 'narrowed', uo: '20–30 mL/h', mental: 'anxious' };
  if (loss <= 40) return { cls: 'III', hr: '120–140', bp: 'falling', pp: 'narrowed', uo: '5–15 mL/h', mental: 'confused' };
  return { cls: 'IV', hr: '>140', bp: 'low', pp: 'narrowed', uo: 'negligible', mental: 'lethargic' };
}

export default function ShockLesson() {
  const [kind, setKind] = useState<Kind>('normal');
  const [c, setC] = useState<CircuitIn>({ ...PRESETS.normal });
  const r = useMemo(() => circuit(c), [c]);
  const set = (k: keyof CircuitIn) => (x: number) => setC((s) => ({ ...s, [k]: x }));
  const [loss, setLoss] = useState(10);
  const hc = hemorrhageClass(loss);
  const hr = useMemo(() => circuit({ volume: 1 - loss / 100 * 1.15, contractility: 1, tone: 1 + loss / 100, obstruction: 0 }), [loss]);

  return (
    <div className="space-y-10">
      <Section title="Shock is failure of oxygen delivery, not low blood pressure" kicker="Core idea">
        <p className="text-muted-foreground">Blood pressure = cardiac output × resistance. There are only four ways to lose it: not enough volume, a failing pump, lost vascular tone, or an obstruction to flow. Real patients often have two at once (septic shock is distributive plus hypovolemic, often plus a septic cardiomyopathy).</p>
        <div className="panel p-4 font-mono text-sm">MAP − CVP = CO × SVR / 80 &nbsp;·&nbsp; CO = SV × HR</div>
      </Section>

      <Section title="Circulation lab" kicker="Interactive">
        <Segmented size="sm" value={kind} onChange={(k) => { setKind(k); const { label: _x, ...rest } = PRESETS[k]; void _x; setC(rest); }} options={(Object.keys(PRESETS) as Kind[]).map((k) => ({ value: k, label: PRESETS[k].label }))} />
        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="panel p-2"><Circuit c={c} r={r} /></div>
          <div className="space-y-3">
            <div className="panel space-y-3 p-4">
              <Slider label="Volume (preload)" min={0.4} max={1.5} step={0.01} value={c.volume} onChange={set('volume')} format={(x) => `${fmt(x * 100, 0)}%`} />
              <Slider label="Pump (contractility)" min={0.2} max={1.3} step={0.01} value={c.contractility} onChange={set('contractility')} format={(x) => `${fmt(x * 100, 0)}%`} />
              <Slider label="Vascular tone (SVR)" min={0.3} max={1.8} step={0.01} value={c.tone} onChange={set('tone')} format={(x) => `${fmt(x * 100, 0)}%`} />
              <Slider label="Obstruction" min={0} max={0.9} step={0.01} value={c.obstruction} onChange={set('obstruction')} format={(x) => `${fmt(x * 100, 0)}%`} />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-10">
          <Stat label="MAP" value={fmt(r.map, 0)} tone={r.map < 65 ? 'bad' : r.map < 70 ? 'warn' : 'good'} />
          <Stat label="BP" value={`${fmt(r.sbp, 0)}/${fmt(r.dbp, 0)}`} />
          <Stat label="HR" value={fmt(r.hr, 0)} tone={r.hr > 120 ? 'bad' : r.hr > 100 ? 'warn' : 'default'} />
          <Stat label="Shock idx" value={fmt(r.shockIndex, 2)} tone={r.shockIndex >= 1 ? 'bad' : r.shockIndex > 0.8 ? 'warn' : 'good'} />
          <Stat label="CO" value={fmt(r.co, 1)} unit="L/m" tone={r.co < 3.5 ? 'bad' : 'default'} />
          <Stat label="SVR" value={fmt(r.svr, 0)} />
          <Stat label="CVP" value={fmt(r.cvp, 0)} tone={r.cvp > 14 ? 'warn' : 'default'} />
          <Stat label="PCWP" value={fmt(r.pcwp, 0)} tone={r.pcwp > 18 ? 'bad' : 'default'} />
          <Stat label="SvO2" value={fmt(r.svo2, 0)} unit="%" tone={r.svo2 < 60 ? 'bad' : 'default'} />
          <Stat label="Lactate" value={fmt(r.lactateTarget, 1)} tone={r.lactateTarget > 4 ? 'bad' : r.lactateTarget > 2 ? 'warn' : 'good'} />
        </div>
        <Callout kind="model">Directionally faithful, numerically simplified. The baroreflex raises heart rate as MAP falls; the distributive setting lowers extraction so SvO2 stays high. Use it to learn patterns, not to dose drugs.</Callout>
      </Section>

      <Section title="Hemodynamic fingerprints" kicker="Pattern recognition">
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground"><tr>{['Shock', 'CVP', 'PCWP', 'CO', 'SVR', 'SvO2', 'Bedside clue'].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
            <tbody>
              {FINGERPRINT.map((f) => (
                <tr key={f.k} className="border-t border-border">
                  <td className="px-3 py-2 font-semibold capitalize">{f.k}</td>
                  {[f.cvp, f.pcwp, f.co, f.svr, f.svo2].map((x, i) => <td key={i} className={cn('num px-3 py-2 text-base', x.startsWith('↑') ? 'text-rose-400' : x.startsWith('↓') ? 'text-sky-400' : '')}>{x}</td>)}
                  <td className="px-3 py-2 text-muted-foreground">{f.clue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <NameThatShock />
        <Cite ids={['vincent']} />
      </Section>

      <Section title="Hemorrhage: compensation hides blood loss" kicker="Interactive">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="panel space-y-3 p-4">
            <Slider label="Blood volume lost" unit="%" min={0} max={50} value={loss} onChange={setLoss} />
            <div className="h-3 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-rose-500 transition-all" style={{ width: `${100 - loss}%` }} /></div>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Class" value={hc.cls} tone={loss > 30 ? 'bad' : loss > 15 ? 'warn' : 'good'} big />
              <Stat label="Model HR" value={fmt(hr.hr, 0)} />
              <Stat label="Model MAP" value={fmt(hr.map, 0)} tone={hr.map < 65 ? 'bad' : 'default'} />
            </div>
          </div>
          <div className="panel p-4 text-sm">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Typical findings (approximate teaching bands)</div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
              <dt className="text-muted-foreground">Heart rate</dt><dd className="num">{hc.hr}</dd>
              <dt className="text-muted-foreground">Systolic BP</dt><dd>{hc.bp}</dd>
              <dt className="text-muted-foreground">Pulse pressure</dt><dd>{hc.pp}</dd>
              <dt className="text-muted-foreground">Urine output</dt><dd>{hc.uo}</dd>
              <dt className="text-muted-foreground">Mental state</dt><dd>{hc.mental}</dd>
            </dl>
            <p className="mt-3 text-muted-foreground">Blood pressure often holds until about a third of blood volume is gone. Elderly patients, beta-blockers and pacemakers blunt the tachycardia; athletes and children hide losses longer.</p>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <Callout kind="evidence">
            <p>Balanced transfusion (PROPPR, 1:1:1 vs 1:1:2): no significant difference in 24-hour or 30-day mortality, but more patients achieved hemostasis (86% vs 78%) and fewer died of exsanguination in 24 h (9.2% vs 14.6%). CRASH-2: tranexamic acid lowered all-cause mortality (14.5% vs 16.0%); its benefit is limited to early use, within 3 hours of injury.</p>
            <Cite ids={['proppr', 'crash2']} />
          </Callout>
          <Callout kind="kids">Children compensate with tachycardia and vasoconstriction until late. Hypotension in a child is a pre-arrest sign. Judge perfusion by capillary refill, mental status, urine output and lactate.</Callout>
        </div>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <MiniCheck id="s1" />
        <MiniCheck id="s2" />
        <MiniCheck id="s3" />
        <MiniCheck id="s4" />
      </div>
    </div>
  );
}
