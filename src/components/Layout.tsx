import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { Activity, BookOpen, Calculator, FlaskConical, ListChecks, Menu, Stethoscope, X, Library } from 'lucide-react';
import { LESSONS } from '@/data/lessons';
import { useProgress } from '@/lib/progress';
import { cn } from '@/lib/utils';

const MAIN = [
  { to: '/lab', label: 'Cascade lab', icon: FlaskConical },
  { to: '/cases', label: 'Cases', icon: Stethoscope },
  { to: '/quiz', label: 'Questions', icon: ListChecks },
  { to: '/tools', label: 'Scores', icon: Calculator },
  { to: '/sources', label: 'Sources', icon: Library },
];

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  const done = useProgress((s) => s.lessonsDone);
  const link = ({ isActive }: { isActive: boolean }) => cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors', isActive ? 'bg-primary/15 text-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground');
  return (
    <nav className="space-y-6">
      <div>
        <div className="mb-1 flex items-center gap-2 px-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground"><BookOpen className="h-3.5 w-3.5" />Lessons</div>
        {LESSONS.map((l) => (
          <NavLink key={l.slug} to={`/learn/${l.slug}`} className={link} onClick={onNavigate}>
            <span className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold" style={{ background: done[l.slug] ? l.color : `${l.color}33`, color: done[l.slug] ? '#0b1020' : l.color }}>{done[l.slug] ? '✓' : l.n}</span>
            {l.title}
          </NavLink>
        ))}
      </div>
      <div>
        <div className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Practice</div>
        {MAIN.map((m) => <NavLink key={m.to} to={m.to} className={link} onClick={onNavigate}><m.icon className="h-4 w-4" />{m.label}</NavLink>)}
      </div>
    </nav>
  );
}

export default function Layout() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); }, [loc.pathname]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-3 px-4">
          <button className="btn-ghost -ml-2 p-2 lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}><Menu className="h-5 w-5" /></button>
          <Link to="/" className="flex items-center gap-2 font-semibold"><Activity className="h-5 w-5 text-primary" />Systems Pathophysiology</Link>
          <div className="ml-auto hidden gap-1 md:flex lg:hidden">{MAIN.slice(0, 4).map((m) => <NavLink key={m.to} to={m.to} className={({ isActive }) => cn('rounded-md px-3 py-1.5 text-sm', isActive ? 'bg-secondary' : 'text-muted-foreground hover:text-foreground')}>{m.label}</NavLink>)}</div>
        </div>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 overflow-y-auto border-r border-border bg-background p-4">
            <div className="mb-4 flex items-center justify-between"><span className="font-semibold">Menu</span><button className="btn-ghost p-2" aria-label="Close menu" onClick={() => setOpen(false)}><X className="h-5 w-5" /></button></div>
            <Nav onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
      <div className="mx-auto flex max-w-[1400px] gap-8 px-4">
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 overflow-y-auto py-6 lg:block"><Nav /></aside>
        <main className="min-w-0 flex-1 py-8">
          <Outlet />
          <footer className="mt-16 border-t border-border pt-4 text-xs text-muted-foreground">For learning; check local protocols and current guidelines before applying to patients.</footer>
        </main>
      </div>
    </div>
  );
}
