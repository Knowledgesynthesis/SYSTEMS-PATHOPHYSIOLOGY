import { ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BookOpen, Baby, Lightbulb, FlaskConical, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SRC, sourceLink } from '@/data/sources';
import { QUESTIONS } from '@/data/questions';
import { useProgress } from '@/lib/progress';

export function Section({ title, kicker, children, id }: { title: string; kicker?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-4">
      <div>
        {kicker && <div className="text-xs font-semibold uppercase tracking-wider text-primary">{kicker}</div>}
        <h2 className="text-xl font-semibold sm:text-2xl">{title}</h2>
      </div>
      {children}
    </section>
  );
}

const CALLOUT = {
  pearl: { icon: Lightbulb, cls: 'border-emerald-500/40 bg-emerald-500/5', title: 'Pearl', tone: 'text-emerald-400' },
  trap: { icon: AlertTriangle, cls: 'border-amber-500/40 bg-amber-500/5', title: 'Trap', tone: 'text-amber-400' },
  evidence: { icon: BookOpen, cls: 'border-sky-500/40 bg-sky-500/5', title: 'Evidence', tone: 'text-sky-400' },
  kids: { icon: Baby, cls: 'border-pink-500/40 bg-pink-500/5', title: 'Children', tone: 'text-pink-400' },
  model: { icon: FlaskConical, cls: 'border-slate-500/40 bg-slate-500/5', title: 'About this model', tone: 'text-slate-300' },
} as const;

export function Callout({ kind, title, children }: { kind: keyof typeof CALLOUT; title?: string; children: ReactNode }) {
  const c = CALLOUT[kind];
  const Icon = c.icon;
  return (
    <div className={cn('rounded-xl border p-4 text-sm leading-relaxed', c.cls)}>
      <div className={cn('mb-1 flex items-center gap-2 font-semibold', c.tone)}>
        <Icon className="h-4 w-4 shrink-0" />
        {title ?? c.title}
      </div>
      <div className="text-foreground/90 [&_p+p]:mt-2">{children}</div>
    </div>
  );
}

export function Cite({ ids }: { ids: string[] }) {
  return (
    <span className="inline">
      {ids.map((id) => {
        const s = SRC[id];
        if (!s) return null;
        return (
          <a key={id} href={sourceLink(s)} target="_blank" rel="noreferrer" title={s.cite} className="ml-1 inline-block rounded bg-secondary px-1.5 py-0.5 align-middle text-[10px] font-medium text-muted-foreground hover:text-primary">
            {s.short}
          </a>
        );
      })}
    </span>
  );
}

export function Stat({ label, value, unit, tone = 'default', hint, big }: { label: string; value: string | number; unit?: string; tone?: 'default' | 'good' | 'warn' | 'bad'; hint?: string; big?: boolean }) {
  const toneCls = { default: 'text-foreground', good: 'text-emerald-400', warn: 'text-amber-400', bad: 'text-rose-400' }[tone];
  return (
    <div className="rounded-lg bg-secondary/60 px-3 py-2" title={hint}>
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={cn('num font-semibold transition-colors', big ? 'text-2xl' : 'text-lg', toneCls)}>
        {value}
        {unit && <span className="ml-1 text-xs font-normal text-muted-foreground">{unit}</span>}
      </div>
      {hint && <div className="text-[11px] text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange, size = 'md' }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div role="radiogroup" className="inline-flex flex-wrap gap-1 rounded-lg bg-secondary/70 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn('rounded-md font-medium transition-colors', size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm', value === o.value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Slider({ label, value, min, max, step = 1, unit, onChange, format, hint }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void; format?: (v: number) => string; hint?: string }) {
  return (
    <label className="block">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="num font-semibold text-primary">
          {format ? format(value) : value}
          {unit && <span className="ml-0.5 text-xs font-normal text-muted-foreground">{unit}</span>}
        </span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} aria-label={label} />
      {hint && <div className="-mt-1 text-[11px] text-muted-foreground">{hint}</div>}
    </label>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn('relative h-5 w-9 shrink-0 rounded-full transition-colors', checked ? 'bg-primary' : 'bg-secondary')}>
        <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all', checked ? 'left-[18px]' : 'left-0.5')} />
      </button>
      <span>{label}</span>
    </label>
  );
}

export function NumberField({ label, value, onChange, step = 1, unit, min, max }: { label: string; value: number; onChange: (v: number) => void; step?: number; unit?: string; min?: number; max?: number }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      <div className="flex items-center rounded-lg border border-border bg-background focus-within:ring-2 focus-within:ring-ring">
        <input type="number" inputMode="decimal" className="num w-full bg-transparent px-3 py-2 outline-none" value={Number.isFinite(value) ? value : ''} step={step} min={min} max={max} onChange={(e) => onChange(parseFloat(e.target.value))} />
        {unit && <span className="pr-3 text-xs text-muted-foreground">{unit}</span>}
      </div>
    </label>
  );
}

/** Inline question taken from the question bank. */
export function MiniCheck({ id }: { id: string }) {
  const q = QUESTIONS.find((x) => x.id === id);
  const record = useProgress((s) => s.recordAnswer);
  const [picked, setPicked] = useState<number | null>(null);
  if (!q) return null;
  return (
    <div className="panel p-4">
      <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">Check yourself</div>
      <p className="mb-3 font-medium">{q.stem}</p>
      <div className="grid gap-2">
        {q.options.map((o, i) => {
          const done = picked !== null;
          const right = i === q.answer;
          return (
            <button
              key={i}
              disabled={done}
              onClick={() => { setPicked(i); record(q.id, right); }}
              className={cn('flex items-start gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                !done && 'border-border hover:border-primary/60 hover:bg-secondary/60',
                done && right && 'border-emerald-500/60 bg-emerald-500/10',
                done && !right && picked === i && 'border-rose-500/60 bg-rose-500/10',
                done && !right && picked !== i && 'border-border opacity-60')}
            >
              {done && right && <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />}
              {done && !right && picked === i && <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />}
              <span>{o}</span>
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div className="fade-up mt-3 text-sm text-muted-foreground">
          <span className={picked === q.answer ? 'font-semibold text-emerald-400' : 'font-semibold text-rose-400'}>{picked === q.answer ? 'Correct. ' : 'Not quite. '}</span>
          {q.why}
          {q.src && <Cite ids={q.src} />}
        </div>
      )}
    </div>
  );
}

export function NextLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="btn-primary w-full justify-between sm:w-auto">
      {label} <span aria-hidden>→</span>
    </Link>
  );
}
