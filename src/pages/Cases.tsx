import { useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, RotateCcw, XCircle } from 'lucide-react';
import { CASES, type Case, type Vitals } from '@/data/cases';
import { Cite } from '@/components/kit';
import { useProgress } from '@/lib/progress';
import { useLoop } from '@/lib/useAnim';
import { cn } from '@/lib/utils';

function ecg(x: number) {
  // one beat on 0..1
  const g = (c: number, w: number, a: number) => a * Math.exp(-((x - c) ** 2) / (2 * w * w));
  return g(0.18, 0.025, 0.12) - g(0.36, 0.008, 0.15) + g(0.4, 0.01, 1) - g(0.44, 0.01, 0.25) + g(0.7, 0.05, 0.25);
}

function Monitor({ v }: { v: Vitals }) {
  const phase = useLoop(4000);
  const beats = (v.hr / 60) * 4; // beats in 4 s window
  const W = 400;
  const path = useMemo(() => {
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const x = i / 200;
      const y = 40 - ecg((x * beats) % 1) * 30;
      d += `${i ? 'L' : 'M'} ${x * W} ${y.toFixed(1)} `;
    }
    return d;
  }, [beats]);
  const pleth = useMemo(() => {
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const x = i / 200;
      const p = (x * beats) % 1;
      const y = 40 - (Math.max(0, Math.sin(Math.PI * Math.min(1, p / 0.35))) * 22 + (p > 0.35 ? 10 * Math.exp(-(p - 0.35) * 4) : 0));
      d += `${i ? 'L' : 'M'} ${x * W} ${y.toFixed(1)} `;
    }
    return d;
  }, [beats]);
  const map = Math.round((v.sbp + 2 * v.dbp) / 3);
  const cursor = phase * W;
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-black/60 p-3 font-mono">
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div className="space-y-1">
          <svg viewBox={`0 0 ${W} 50`} className="w-full" aria-hidden>
            <path d={path} fill="none" stroke="#4ade80" strokeWidth={1.6} />
            <rect x={cursor} y={0} width={14} height={50} fill="black" />
          </svg>
          <svg viewBox={`0 0 ${W} 50`} className="w-full" aria-hidden>
            <path d={pleth} fill="none" stroke="#38bdf8" strokeWidth={1.6} />
            <rect x={cursor} y={0} width={14} height={50} fill="black" />
          </svg>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-right">
          <div><div className="text-[10px] text-emerald-400">HR</div><div className={cn('text-2xl font-bold text-emerald-400', v.hr > 140 && 'animate-pulse')}>{v.hr}</div></div>
          <div><div className="text-[10px] text-sky-400">SpO₂</div><div className={cn('text-2xl font-bold text-sky-400', v.spo2 < 90 && 'text-rose-400')}>{v.spo2}</div></div>
          <div><div className="text-[10px] text-rose-300">NIBP</div><div className={cn('text-lg font-bold text-rose-300')}>{v.sbp}/{v.dbp}</div><div className="text-[10px] text-rose-300">({map})</div></div>
          <div><div className="text-[10px] text-amber-300">RR · T</div><div className="text-lg font-bold text-amber-300">{v.rr}</div><div className="text-[10px] text-amber-300">{v.temp.toFixed(1)}°C</div></div>
        </div>
      </div>
      {v.note && <div className="mt-1 text-xs text-muted-foreground">{v.note}</div>}
    </div>
  );
}

function Player({ c, onExit }: { c: Case; onExit: () => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [firstTry, setFirstTry] = useState<boolean[]>([]);
  const [finished, setFinished] = useState(false);
  const recordCase = useProgress((s) => s.recordCase);
  const st = c.steps[i];
  const choice = picked !== null ? st.choices[picked] : null;
  const vitals: Vitals = choice && !choice.good && choice.worse ? { ...st.vitals, ...choice.worse } : st.vitals;
  const score = firstTry.filter(Boolean).length;
  const pick = (k: number) => {
    setPicked(k);
    if (firstTry.length === i) setFirstTry([...firstTry, st.choices[k].good]);
  };
  const next = () => {
    if (i + 1 < c.steps.length) { setI(i + 1); setPicked(null); }
    else { setFinished(true); recordCase(c.id, Math.round((score / c.steps.length) * 100)); }
  };
  if (finished) {
    return (
      <div className="fade-up space-y-4">
        <div className="panel p-6 text-center">
          <div className="text-sm text-muted-foreground">First-try decisions</div>
          <div className="num text-5xl font-bold">{score}/{c.steps.length}</div>
        </div>
        <div className="panel p-5">
          <div className="mb-2 font-semibold">What to keep</div>
          <ul className="list-disc space-y-1 pl-5 text-sm">{c.debrief.map((d) => <li key={d}>{d}</li>)}</ul>
          <div className="mt-3 text-xs text-muted-foreground">Evidence: <Cite ids={c.src} /></div>
        </div>
        <div className="flex gap-2"><button className="btn-outline" onClick={() => { setI(0); setPicked(null); setFirstTry([]); setFinished(false); }}><RotateCcw className="h-4 w-4" />Replay</button><button className="btn-primary" onClick={onExit}>All cases</button></div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {c.steps.map((_, k) => <div key={k} className={cn('h-1.5 flex-1 rounded-full', k < i ? (firstTry[k] ? 'bg-emerald-500' : 'bg-amber-500') : k === i ? 'bg-primary' : 'bg-secondary')} />)}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-3">
          <div><div className="text-xs font-semibold uppercase tracking-wider text-primary">{st.title}</div><p className="mt-1 text-sm">{st.text}</p></div>
          <Monitor v={vitals} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {st.labs.map(([k, v, tone]) => (
              <div key={k} className={cn('rounded-lg border px-3 py-2', tone === 'bad' ? 'border-rose-500/50 bg-rose-500/5' : tone === 'warn' ? 'border-amber-500/40 bg-amber-500/5' : 'border-border')}>
                <div className="text-[11px] text-muted-foreground">{k}</div><div className="num text-sm font-semibold">{v}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <div className="font-semibold">{st.question}</div>
          {st.choices.map((ch, k) => (
            <button key={k} onClick={() => pick(k)} disabled={choice?.good}
              className={cn('w-full rounded-lg border p-3 text-left text-sm transition-colors', picked === k ? (ch.good ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10') : 'border-border hover:border-primary/60 hover:bg-secondary/40')}>
              {ch.label}
            </button>
          ))}
          {choice && (
            <div className={cn('fade-up flex gap-2 rounded-lg p-3 text-sm', choice.good ? 'bg-emerald-500/10' : 'bg-rose-500/10')}>
              {choice.good ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />}
              <div>{choice.feedback}{!choice.good && <span className="block pt-1 text-muted-foreground">Choose again.</span>}</div>
            </div>
          )}
          {choice?.good && <button className="btn-primary" onClick={next}>{i + 1 < c.steps.length ? 'Continue' : 'Debrief'}<ChevronRight className="h-4 w-4" /></button>}
        </div>
      </div>
    </div>
  );
}

export default function Cases() {
  const [open, setOpen] = useState<string | null>(null);
  const done = useProgress((s) => s.casesDone);
  const c = CASES.find((x) => x.id === open);
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">Practice</div>
        <h1 className="text-3xl font-bold">Bedside cases</h1>
        {!c && <p className="max-w-3xl text-muted-foreground">Make the call at each step. A wrong choice shows you what it does to the monitor, then lets you choose again.</p>}
      </header>
      {c ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><div><h2 className="text-xl font-semibold">{c.title}</h2><div className="text-sm text-muted-foreground">{c.who}</div></div><button className="btn-ghost text-sm" onClick={() => setOpen(null)}>All cases</button></div>
          <Player key={c.id} c={c} onExit={() => setOpen(null)} />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {CASES.map((x) => (
            <button key={x.id} onClick={() => setOpen(x.id)} className="panel group p-5 text-left transition-colors hover:border-primary/60">
              <div className="flex items-start justify-between gap-2"><h2 className="text-lg font-semibold">{x.title}</h2>{done[x.id] !== undefined && <span className="chip">{done[x.id]}%</span>}</div>
              <p className="mt-1 text-sm text-muted-foreground">{x.who}</p>
              <div className="mt-3 flex flex-wrap gap-1">{x.tags.map((t) => <span key={t} className="chip text-xs">{t}</span>)}</div>
              <div className="mt-3 inline-flex items-center gap-1 text-sm text-primary">{x.steps.length} decisions <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
