import { useMemo, useState } from 'react';
import { Callout, Cite, MiniCheck, Section, Segmented, Slider, Stat, Toggle } from '@/components/kit';
import { LineChart } from '@/components/viz/LineChart';
import { cn, fmt } from '@/lib/utils';

type Pat = 'hypoxic' | 'apap' | 'viral' | 'cholestasis' | 'congestive';
// Illustrative curves (multiples of upper limit of normal for ALT; bilirubin mg/dL). Shapes are teaching approximations.
const PAT: Record<Pat, { label: string; alt: (d: number) => number; bili: (d: number) => number; ldh: string; text: string; src?: string[] }> = {
  hypoxic: { label: 'Hypoxic hepatitis', alt: (d) => (d < 1 ? 1 + 60 * d : 61 * Math.exp(-0.55 * (d - 1)) + 1), bili: (d) => 0.8 + 1.5 * (1 - Math.exp(-d / 3)), ldh: 'very high, early', text: 'Low flow, low oxygen content or venous congestion starves zone 3 hepatocytes. Aminotransferases spike within 1–3 days and fall by about half every 2–3 days if the cause is fixed. Roughly half of patients never had documented hypotension.', src: ['hh'] },
  apap: { label: 'Acetaminophen', alt: (d) => (d < 0.8 ? 1 : d < 3 ? 1 + 80 * (d - 0.8) / 2.2 : 81 * Math.exp(-0.5 * (d - 3)) + 1), bili: (d) => 0.8 + 3 * (d > 2 ? 1 - Math.exp(-(d - 2) / 2) : 0), ldh: 'high', text: 'Peak on day 2–4 after ingestion. INR may keep rising after the aminotransferases peak; that, not the ALT, predicts outcome.' },
  viral: { label: 'Acute viral hepatitis', alt: (d) => 1 + 25 * Math.exp(-((d - 7) ** 2) / 18), bili: (d) => 0.8 + 6 * Math.exp(-((d - 9) ** 2) / 20), ldh: 'mildly raised', text: 'Slower rise over a week with jaundice following the aminotransferase peak. LDH stays modest (ALT/LDH ratio often >1.5).' },
  cholestasis: { label: 'Sepsis cholestasis', alt: (d) => 1 + 0.8 * (1 - Math.exp(-d / 3)), bili: (d) => 0.8 + 4 * (1 - Math.exp(-d / 3)), ldh: 'normal', text: 'Cytokines down-regulate bile transporters. Bilirubin climbs over days while aminotransferases barely move. Look for biliary obstruction once, then treat the sepsis.' },
  congestive: { label: 'Congestive hepatopathy', alt: (d) => 1.5 + 0.5 * Math.sin(d / 2), bili: (d) => 1.6 + 0.3 * Math.sin(d / 3), ldh: 'normal', text: 'Chronic right heart failure: mild cholestatic pattern, bilirubin and GGT up, aminotransferases near normal. An acute drop in cardiac output on top turns it into hypoxic hepatitis.' },
};

function LiverLobule({ zone3Hit, chol }: { zone3Hit: number; chol: boolean }) {
  const cells = useMemo(() => {
    const out: { x: number; y: number; r: number }[] = [];
    for (let ring = 1; ring <= 4; ring++) {
      const n = ring * 8;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + ring * 0.2;
        out.push({ x: 110 + Math.cos(a) * ring * 22, y: 110 + Math.sin(a) * ring * 22, r: ring });
      }
    }
    return out;
  }, []);
  return (
    <svg viewBox="0 0 220 220" className="mx-auto w-full max-w-[260px]" role="img" aria-label="Liver lobule">
      {cells.map((c, i) => {
        const dead = c.r <= 2 && zone3Hit > (c.r === 1 ? 0.2 : 0.55);
        return <circle key={i} cx={c.x} cy={c.y} r={9} fill={dead ? '#7c2d12' : chol ? '#a3e635' : '#f59e0b'} opacity={dead ? 0.9 : 0.55} />;
      })}
      <circle cx="110" cy="110" r="8" fill="#60a5fa" />
      <text x="110" y="113" textAnchor="middle" fontSize="7" fill="#0f172a">CV</text>
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const a = (k / 6) * Math.PI * 2;
        return <circle key={k} cx={110 + Math.cos(a) * 104} cy={110 + Math.sin(a) * 104} r={6} fill="#ef4444" />;
      })}
      <text x="110" y="216" textAnchor="middle" fontSize="10" className="fill-muted-foreground">red: portal triads (zone 1) · blue: central vein (zone 3)</text>
    </svg>
  );
}

function AlfCheck() {
  const [child, setChild] = useState(false);
  const [inr, setInr] = useState(1.8);
  const [enceph, setEnceph] = useState(false);
  const [chronic, setChronic] = useState(false);
  const [vitK, setVitK] = useState(true);
  const meets = chronic ? false : child ? vitK && ((inr >= 1.5 && enceph) || inr >= 2) : inr >= 1.5 && enceph;
  const why = chronic
    ? 'Known chronic liver disease: think acute-on-chronic liver failure instead (Wilson disease and autoimmune hepatitis are the classic exceptions).'
    : child
      ? `PALF needs a coagulopathy not corrected by vitamin K: INR ≥1.5 with encephalopathy, or INR ≥2.0 with or without it.${!vitK ? ' Give vitamin K and recheck first.' : ''}`
      : 'Adult ALF: INR ≥1.5 plus any degree of encephalopathy, no prior cirrhosis, illness under 26 weeks.';
  return (
    <div className="panel space-y-3 p-4">
      <div className="flex items-center justify-between"><div className="font-semibold">Is it acute liver failure?</div><Cite ids={['alf', 'palf']} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle label="Child (PALF criteria)" checked={child} onChange={setChild} />
        <Toggle label="Encephalopathy present" checked={enceph} onChange={setEnceph} />
        <Toggle label="Known chronic liver disease" checked={chronic} onChange={setChronic} />
        {child && <Toggle label="INR not corrected by vitamin K" checked={vitK} onChange={setVitK} />}
      </div>
      <Slider label="INR" min={1} max={5} step={0.1} value={inr} onChange={setInr} format={(v) => fmt(v, 1)} />
      <div className={cn('rounded-md px-3 py-2 text-sm font-semibold', meets ? 'bg-rose-500/15 text-rose-300' : 'bg-secondary text-muted-foreground')}>{meets ? 'Meets acute liver failure criteria: contact a transplant center early' : 'Does not meet criteria'}</div>
      <p className="text-xs text-muted-foreground">{why}</p>
    </div>
  );
}

export default function LiverLesson() {
  const [p, setP] = useState<Pat>('hypoxic');
  const [day, setDay] = useState(2);
  const d = PAT[p];
  const days = Array.from({ length: 57 }, (_, i) => i * 0.25);
  const zone3 = p === 'hypoxic' || p === 'apap' ? Math.min(1, d.alt(day) / 50) : 0;
  return (
    <div className="space-y-10">
      <Section title="The liver shows the timing of an insult" kicker="Core idea">
        <p className="text-muted-foreground">Zone 3 cells around the central vein get the least oxygen and do most drug metabolism. That is why shock, congestion and acetaminophen all hit the same cells, and why the shape of the enzyme curve over days tells you more than any single value.</p>
      </Section>

      <Section title="Enzyme curves over time" kicker="Interactive">
        <Segmented size="sm" value={p} onChange={setP} options={(Object.keys(PAT) as Pat[]).map((k) => ({ value: k, label: PAT[k].label }))} />
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="panel p-3">
            <LineChart
              series={[
                { name: 'ALT (× upper limit)', color: '#f59e0b', points: days.map((x) => ({ x, y: d.alt(x) })) },
                { name: 'Bilirubin (mg/dL) × 10', color: '#a3e635', points: days.map((x) => ({ x, y: d.bili(x) * 10 })) },
              ]}
              xDomain={[0, 14]} yDomain={[0, 90]} xLabel="Days after insult" height={240}
              hlines={[{ y: 20, color: '#f43f5e', label: '20× ULN' }]}
              vlines={[{ x: day, color: '#e2e8f0' }]}
            />
            <div className="px-2"><Slider label="Day" min={0} max={14} step={0.25} value={day} onChange={setDay} format={(v) => fmt(v, 1)} /></div>
          </div>
          <div className="space-y-3">
            <div className="panel p-3"><LiverLobule zone3Hit={zone3} chol={p === 'cholestasis' || p === 'congestive'} /></div>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="ALT" value={`${fmt(d.alt(day), 0)}×`} tone={d.alt(day) > 20 ? 'bad' : d.alt(day) > 3 ? 'warn' : 'default'} />
              <Stat label="Bilirubin" value={fmt(d.bili(day), 1)} unit="mg/dL" tone={d.bili(day) >= 2 ? 'warn' : 'default'} />
              <Stat label="LDH" value={d.ldh} />
            </div>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">{d.text} {d.src && <Cite ids={d.src} />}</p>
        <p className="text-xs text-muted-foreground">Curve shapes are illustrative, not patient data.</p>
      </Section>

      <Section title="What a failing liver stops doing" kicker="Function, not enzymes">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Clotting factors" value="INR rises" hint="Factor VII has the shortest half-life (~6 h), so INR moves first" />
          <Stat label="Glucose" value="hypoglycemia" hint="Check glucose hourly in acute liver failure, especially in children" />
          <Stat label="Ammonia" value="rises" hint="Arterial ammonia >150–200 µmol/L raises cerebral edema risk" />
          <Stat label="Lactate" value="clears slowly" hint="Liver clears most lactate; high lactate can persist after shock is fixed" />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <AlfCheck />
          <div className="space-y-3">
            <Callout kind="trap">ALT 3,000 after an arrest is not viral hepatitis. Look for the low-flow or congestion episode 1–3 days earlier and an LDH that is far higher than ALT. <Cite ids={['hh']} /></Callout>
            <Callout kind="pearl">SOFA-2 scores the liver by bilirubin alone, and the Phoenix sepsis score has no liver item. A 40-fold ALT spike adds no points, so read the enzymes yourself.</Callout>
            <Callout kind="kids">In pediatric acute liver failure the cause is unknown in a large share of cases, and metabolic disease is common in infants. Check glucose often. <Cite ids={['palf']} /></Callout>
          </div>
        </div>
      </Section>

      <div className="grid gap-4 md:grid-cols-3">
        {['v1', 'v2', 'v3'].map((id) => <MiniCheck key={id} id={id} />)}
      </div>
    </div>
  );
}
