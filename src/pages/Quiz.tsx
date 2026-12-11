import { useMemo, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { MiniCheck, Segmented } from '@/components/kit';
import { QUESTIONS, type Question } from '@/data/questions';
import { LESSONS } from '@/data/lessons';
import { useProgress } from '@/lib/progress';
import { cn } from '@/lib/utils';

type Topic = Question['topic'];
const TOPIC_LABEL: Record<Topic, string> = { ...Object.fromEntries(LESSONS.map((l) => [l.slug, l.title])), integration: 'Putting it together' } as Record<Topic, string>;
const TOPICS = Object.keys(TOPIC_LABEL) as Topic[];

function shuffle<T>(a: T[]) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

export default function Quiz() {
  const qs = useProgress((s) => s.questions);
  const [mode, setMode] = useState<'all' | 'weak' | Topic>('all');
  const [seed, setSeed] = useState(0);
  const pool = useMemo(() => {
    const base = mode === 'all' ? QUESTIONS : mode === 'weak' ? QUESTIONS.filter((q) => !qs[q.id] || !qs[q.id].lastCorrect) : QUESTIONS.filter((q) => q.topic === mode);
    return shuffle(base);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, seed]);
  const [idx, setIdx] = useState(0);
  const q = pool[idx];
  const mastery = TOPICS.map((t) => {
    const list = QUESTIONS.filter((q) => q.topic === t);
    const right = list.filter((q) => qs[q.id]?.lastCorrect).length;
    return { t, right, n: list.length };
  });
  const totalRight = mastery.reduce((a, m) => a + m.right, 0);
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">Self-test</div>
        <h1 className="text-3xl font-bold">Question bank</h1>
        <p className="max-w-3xl text-muted-foreground">{QUESTIONS.length} questions, each with the reasoning and its source. A topic counts as mastered when your latest answer to every question in it is right.</p>
      </header>

      <div className="panel p-4">
        <div className="mb-3 flex items-baseline justify-between"><div className="font-semibold">Mastery</div><div className="num text-sm text-muted-foreground">{totalRight}/{QUESTIONS.length}</div></div>
        <div className="grid gap-2 sm:grid-cols-3">
          {mastery.map((m) => (
            <button key={m.t} onClick={() => { setMode(m.t); setIdx(0); }} className={cn('rounded-lg border p-2 text-left text-xs transition-colors hover:border-primary/60', mode === m.t ? 'border-primary' : 'border-border')}>
              <div className="flex justify-between"><span>{TOPIC_LABEL[m.t]}</span><span className="num">{m.right}/{m.n}</span></div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full bg-primary transition-all" style={{ width: `${(m.right / m.n) * 100}%` }} /></div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented size="sm" value={mode === 'all' || mode === 'weak' ? mode : ('topic' as never)} onChange={(v) => { setMode(v as 'all' | 'weak'); setIdx(0); }} options={[{ value: 'all', label: 'All topics' }, { value: 'weak', label: 'Not yet right' }]} />
        {mode !== 'all' && mode !== 'weak' && <span className="chip">{TOPIC_LABEL[mode]}</span>}
        <button className="btn-ghost text-sm" onClick={() => { setSeed(seed + 1); setIdx(0); }}><Shuffle className="h-4 w-4" />Reshuffle</button>
      </div>

      {q ? (
        <div className="space-y-3">
          <div className="text-sm text-muted-foreground">Question {idx + 1} of {pool.length} · {TOPIC_LABEL[q.topic]}</div>
          <MiniCheck key={q.id + seed} id={q.id} />
          <div className="flex gap-2">
            <button className="btn-outline" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>Previous</button>
            <button className="btn-primary" disabled={idx >= pool.length - 1} onClick={() => setIdx(idx + 1)}>Next question</button>
          </div>
        </div>
      ) : (
        <div className="panel p-6 text-center text-muted-foreground">Every question here was right on your last attempt.</div>
      )}
    </div>
  );
}
