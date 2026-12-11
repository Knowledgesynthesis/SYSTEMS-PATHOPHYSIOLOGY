import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, FlaskConical, Stethoscope, ListChecks, Calculator } from 'lucide-react';
import { LESSONS } from '@/data/lessons';
import { QUESTIONS } from '@/data/questions';
import { useProgress } from '@/lib/progress';
import { cn } from '@/lib/utils';

function PathMap() {
  const done = useProgress((s) => s.lessonsDone);
  // two rows of four, snake path
  const pos = LESSONS.map((_, i) => {
    const row = Math.floor(i / 4);
    const col = row === 0 ? i % 4 : 3 - (i % 4);
    return { x: 80 + col * 160, y: 60 + row * 130 };
  });
  const d = pos.map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : i === 4 ? `C ${pos[3].x + 80} ${pos[3].y}, ${p.x + 80} ${p.y}, ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');
  return (
    <svg viewBox="0 0 640 250" className="w-full" role="img" aria-label="Learning path">
      <path d={d} fill="none" stroke="hsl(var(--border))" strokeWidth={4} />
      <path d={d} fill="none" stroke="hsl(var(--primary))" strokeWidth={2} className="flow-dash" opacity={0.7} />
      {LESSONS.map((l, i) => (
        <Link key={l.slug} to={`/learn/${l.slug}`}>
          <g className="cursor-pointer">
            <circle cx={pos[i].x} cy={pos[i].y} r={30} fill="hsl(var(--card))" stroke={l.color} strokeWidth={done[l.slug] ? 4 : 2} />
            <text x={pos[i].x} y={pos[i].y + 6} textAnchor="middle" fontSize={18} fontWeight={700} fill={l.color}>{done[l.slug] ? '✓' : l.n}</text>
            <text x={pos[i].x} y={pos[i].y + 48} textAnchor="middle" fontSize={12} className="fill-foreground">{l.title}</text>
          </g>
        </Link>
      ))}
    </svg>
  );
}

export default function Home() {
  const done = useProgress((s) => s.lessonsDone);
  const qs = useProgress((s) => s.questions);
  const nDone = LESSONS.filter((l) => done[l.slug]).length;
  const next = LESSONS.find((l) => !done[l.slug]) ?? LESSONS[0];
  const right = QUESTIONS.filter((q) => qs[q.id]?.lastCorrect).length;
  return (
    <div className="space-y-10">
      <section className="grid items-center gap-8 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-4">
          <h1 className="text-4xl font-bold leading-tight md:text-5xl">How one failing organ pulls down the rest</h1>
          <p className="text-lg text-muted-foreground">Shock, sepsis, ARDS, AKI, DIC and the liver in critical illness, taught with living models you can push, break and fix. Current to the 2026 Surviving Sepsis Campaign, SOFA-2, Phoenix, the Global ARDS definition and PALICC-2.</p>
          <div className="flex flex-wrap gap-3">
            <Link to={`/learn/${next.slug}`} className="btn-primary">{nDone ? 'Continue' : 'Start'}: {next.title}<ArrowRight className="h-4 w-4" /></Link>
            <Link to="/lab" className="btn-outline">Open the cascade lab</Link>
          </div>
          <div className="flex gap-6 text-sm text-muted-foreground">
            <span><b className="num text-foreground">{nDone}</b>/{LESSONS.length} lessons</span>
            <span><b className="num text-foreground">{right}</b>/{QUESTIONS.length} questions right</span>
          </div>
        </div>
        <div className="panel p-4"><PathMap /></div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: '/lab', icon: FlaskConical, title: 'Cascade lab', text: 'Run septic, cardiogenic or hemorrhagic shock hour by hour and watch organs fail in sequence.' },
          { to: '/cases', icon: Stethoscope, title: 'Bedside cases', text: 'Four branching cases, from a 4-year-old in septic shock to a trauma bay.' },
          { to: '/quiz', icon: ListChecks, title: 'Question bank', text: `${QUESTIONS.length} questions with reasoning and sources; tracks what you have mastered.` },
          { to: '/tools', icon: Calculator, title: 'Scores', text: 'SOFA-2, Phoenix, ISTH DIC, SIC, KDIGO, OI/OSI, FENa and PBW, with the reason for each point.' },
        ].map((c) => (
          <Link key={c.to} to={c.to} className="panel group p-5 transition-colors hover:border-primary/60">
            <c.icon className="h-6 w-6 text-primary" />
            <div className="mt-3 font-semibold">{c.title}</div>
            <p className="mt-1 text-sm text-muted-foreground">{c.text}</p>
          </Link>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Lessons</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {LESSONS.map((l) => (
            <Link key={l.slug} to={`/learn/${l.slug}`} className="panel group flex gap-4 p-4 transition-colors hover:border-primary/60">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: `${l.color}22`, color: l.color }}><l.icon className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><span className="font-semibold">{l.n}. {l.title}</span>{done[l.slug] && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}</div>
                <p className={cn('mt-0.5 text-sm text-muted-foreground')}>{l.blurb}</p>
                <div className="mt-1 text-xs text-muted-foreground">{l.minutes} min</div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
