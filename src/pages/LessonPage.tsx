import { lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import { LESSONS, type LessonSlug } from '@/data/lessons';
import { useProgress } from '@/lib/progress';
import { cn } from '@/lib/utils';

const VIEWS: Record<LessonSlug, React.LazyExoticComponent<() => JSX.Element>> = {
  oxygen: lazy(() => import('@/lessons/Oxygen')),
  heart: lazy(() => import('@/lessons/Heart')),
  shock: lazy(() => import('@/lessons/Shock')),
  sepsis: lazy(() => import('@/lessons/Sepsis')),
  lung: lazy(() => import('@/lessons/Lung')),
  kidney: lazy(() => import('@/lessons/Kidney')),
  coag: lazy(() => import('@/lessons/Coag')),
  liver: lazy(() => import('@/lessons/Liver')),
};

export default function LessonPage() {
  const { slug } = useParams();
  const i = LESSONS.findIndex((l) => l.slug === slug);
  const done = useProgress((s) => s.lessonsDone);
  const mark = useProgress((s) => s.markLesson);
  useEffect(() => { window.scrollTo(0, 0); }, [slug]);
  if (i < 0) return <Navigate to="/" replace />;
  const l = LESSONS[i];
  const View = VIEWS[l.slug];
  const prev = LESSONS[i - 1];
  const next = LESSONS[i + 1];
  const isDone = !!done[l.slug];
  return (
    <article className="space-y-8">
      <header className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest" style={{ color: l.color }}><l.icon className="h-4 w-4" />Lesson {l.n} of {LESSONS.length} · {l.minutes} min</div>
        <h1 className="text-3xl font-bold md:text-4xl">{l.title}</h1>
        <p className="max-w-3xl text-muted-foreground">{l.blurb}</p>
      </header>
      <Suspense fallback={<div className="panel h-64 animate-pulse" />}>
        <View />
      </Suspense>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
        {prev ? <Link to={`/learn/${prev.slug}`} className="btn-ghost"><ArrowLeft className="h-4 w-4" />{prev.title}</Link> : <span />}
        <button onClick={() => mark(l.slug, !isDone)} className={cn('btn-outline', isDone && 'border-emerald-500/60 text-emerald-300')}>{isDone ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}{isDone ? 'Completed' : 'Mark complete'}</button>
        {next ? <Link to={`/learn/${next.slug}`} onClick={() => mark(l.slug, true)} className="btn-primary">{next.title}<ArrowRight className="h-4 w-4" /></Link> : <Link to="/lab" onClick={() => mark(l.slug, true)} className="btn-primary">Cascade lab<ArrowRight className="h-4 w-4" /></Link>}
      </footer>
    </article>
  );
}
