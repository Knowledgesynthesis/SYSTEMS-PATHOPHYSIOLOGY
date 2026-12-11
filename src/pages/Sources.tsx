import { ExternalLink } from 'lucide-react';
import { SOURCES, sourceLink } from '@/data/sources';

export default function Sources() {
  const topics = Array.from(new Set(SOURCES.map((s) => s.topic)));
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">Evidence</div>
        <h1 className="text-3xl font-bold">Sources</h1>
        <p className="max-w-3xl text-muted-foreground">Guidelines, definitions and trials behind every number on this site, checked against PubMed and guideline publishers in December 2026. Simulator coefficients and illustrative lab curves are teaching models and are labeled where they appear.</p>
      </header>
      {topics.map((t) => (
        <section key={t} className="space-y-2">
          <h2 className="text-lg font-semibold">{t}</h2>
          <ul className="space-y-2">
            {SOURCES.filter((s) => s.topic === t).map((s) => {
              const href = sourceLink(s);
              return (
                <li key={s.id} id={s.id} className="panel scroll-mt-20 p-3 text-sm">
                  <div className="font-medium">{s.short}</div>
                  <div className="text-muted-foreground">{s.cite}</div>
                  {s.note && <div className="mt-1 text-xs text-amber-300">{s.note}</div>}
                  <div className="mt-1 flex flex-wrap gap-3 text-xs">
                    {href && <a className="inline-flex items-center gap-1 text-primary hover:underline" href={href} target="_blank" rel="noreferrer">{s.doi ? `doi:${s.doi}` : 'Publisher page'}<ExternalLink className="h-3 w-3" /></a>}
                    {s.pmid && <a className="inline-flex items-center gap-1 text-primary hover:underline" href={`https://pubmed.ncbi.nlm.nih.gov/${s.pmid}/`} target="_blank" rel="noreferrer">PubMed {s.pmid}<ExternalLink className="h-3 w-3" /></a>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
