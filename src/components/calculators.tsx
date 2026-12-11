import { useMemo, useState } from 'react';
import { Cite, NumberField, Segmented, Stat, Toggle } from '@/components/kit';
import { OrganRing } from '@/components/viz/Gauge';
import { sofa2, Sofa2Input, phoenix, PhoenixInput, isthDic, DicInput, sic, kdigo, KdigoInput, oi, osi, fena, feurea, pbw } from '@/lib/scores';
import { fmt } from '@/lib/utils';
import { cn } from '@/lib/utils';

export const ORGAN_COLORS: Record<string, string> = { Brain: '#818cf8', Respiratory: '#22d3ee', Cardiovascular: '#fb7185', Liver: '#a3e635', Kidney: '#fbbf24', Hemostasis: '#f472b6', Coagulation: '#f472b6', Neurologic: '#818cf8' };

function Why({ organs }: { organs: Record<string, { pts: number; why: string }> }) {
  return (
    <ul className="space-y-1 text-sm">
      {Object.entries(organs).map(([k, v]) => (
        <li key={k} className="flex items-start gap-2">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: ORGAN_COLORS[k] }} />
          <span className="w-28 shrink-0 text-muted-foreground">{k}</span>
          <span className="num w-5 shrink-0 font-semibold">{v.pts}</span>
          <span className="text-muted-foreground">{v.why}</span>
        </li>
      ))}
    </ul>
  );
}

export function Sofa2Calc() {
  const [i, setI] = useState<Sofa2Input>({ gcs: 15, deliriumDrug: false, pf: 400, advancedResp: false, ecmo: false, map: 80, neEpi: 0, otherVaso: false, mcs: false, bili: 0.8, cr: 0.9, uo: 'normal', rrt: false, plt: 220 });
  const [noVaso, setNoVaso] = useState(false);
  const r = useMemo(() => sofa2(i, noVaso), [i, noVaso]);
  const set = <K extends keyof Sofa2Input>(k: K) => (v: Sofa2Input[K]) => setI((s) => ({ ...s, [k]: v }));
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <NumberField label="GCS (pre-sedation)" value={i.gcs} min={3} max={15} onChange={(v) => set('gcs')(Math.max(3, Math.min(15, Math.round(v || 3))))} />
          <NumberField label="PaO2/FiO2" value={i.pf} unit="mmHg" onChange={(v) => set('pf')(v)} />
          <NumberField label="MAP" value={i.map} unit="mmHg" onChange={(v) => set('map')(v)} />
          <NumberField label="Norepi + epi" value={i.neEpi} step={0.01} unit="µg/kg/min" onChange={(v) => set('neEpi')(Math.max(0, v || 0))} />
          <NumberField label="Bilirubin" value={i.bili} step={0.1} unit="mg/dL" onChange={(v) => set('bili')(v)} />
          <NumberField label="Creatinine" value={i.cr} step={0.1} unit="mg/dL" onChange={(v) => set('cr')(v)} />
          <NumberField label="Platelets" value={i.plt} unit="×10³/µL" onChange={(v) => set('plt')(v)} />
        </div>
        <div>
          <div className="mb-1 text-xs font-medium text-muted-foreground">Urine output</div>
          <Segmented size="sm" value={i.uo} onChange={set('uo')} options={[{ value: 'normal', label: 'Normal' }, { value: 'lt05_6to12', label: '<0.5 for 6–12 h' }, { value: 'lt05_ge12', label: '<0.5 ≥12 h' }, { value: 'lt03_ge24', label: '<0.3 ≥24 h' }, { value: 'anuria_ge12', label: 'Anuria ≥12 h' }]} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle label="Delirium drug treatment" checked={i.deliriumDrug} onChange={set('deliriumDrug')} />
          <Toggle label="Advanced respiratory support (HFNC, NIV, IMV)" checked={i.advancedResp} onChange={set('advancedResp')} />
          <Toggle label="ECMO for respiratory failure" checked={i.ecmo} onChange={set('ecmo')} />
          <Toggle label="Other vasopressor or inotrope" checked={i.otherVaso} onChange={set('otherVaso')} />
          <Toggle label="Mechanical circulatory support" checked={i.mcs} onChange={set('mcs')} />
          <Toggle label="On RRT or meets RRT criteria" checked={i.rrt} onChange={set('rrt')} />
          <Toggle label="Vasopressors unavailable (MAP bands)" checked={noVaso} onChange={setNoVaso} />
        </div>
      </div>
      <div className="space-y-3">
        <OrganRing total={r.total} totalLabel="SOFA-2" organs={Object.entries(r.organs).map(([k, v]) => ({ name: k, pts: v.pts, color: ORGAN_COLORS[k] }))} />
        <Why organs={r.organs} />
        <p className="text-xs text-muted-foreground">A rise of ≥2 points from baseline with suspected infection marks sepsis (Sepsis-3 used the original SOFA). <Cite ids={['sofa2', 'sepsis3']} /></p>
      </div>
    </div>
  );
}

export function PhoenixCalc() {
  const [i, setI] = useState<PhoenixInput>({ ageMonths: 48, pf: undefined, sf: 260, imv: false, anyRespSupport: true, vasoactives: 0, lactate: 3, map: 50, plt: 140, inr: 1.2, ddimer: 1, fibrinogen: 250, gcs: 15, fixedPupils: false });
  const [useSf, setUseSf] = useState(true);
  const r = useMemo(() => phoenix({ ...i, pf: useSf ? undefined : i.pf ?? 400, sf: useSf ? i.sf : undefined }), [i, useSf]);
  const set = <K extends keyof PhoenixInput>(k: K) => (v: PhoenixInput[K]) => setI((s) => ({ ...s, [k]: v }));
  const ageY = i.ageMonths / 12;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <NumberField label={`Age (months) · ${ageY < 1 ? `${i.ageMonths} mo` : `${fmt(ageY, 1)} y`}`} value={i.ageMonths} onChange={(v) => set('ageMonths')(Math.max(0, Math.min(215, Math.round(v || 0))))} />
          <NumberField label="MAP" value={i.map} unit="mmHg" onChange={(v) => set('map')(v)} />
          <NumberField label="Lactate" value={i.lactate} step={0.1} unit="mmol/L" onChange={(v) => set('lactate')(v)} />
          <NumberField label="Vasoactive drugs" value={i.vasoactives} onChange={(v) => set('vasoactives')(Math.max(0, Math.round(v || 0)))} />
          <NumberField label="Platelets" value={i.plt} unit="×10³/µL" onChange={(v) => set('plt')(v)} />
          <NumberField label="INR" value={i.inr} step={0.1} onChange={(v) => set('inr')(v)} />
          <NumberField label="D-dimer" value={i.ddimer} step={0.1} unit="mg/L FEU" onChange={(v) => set('ddimer')(v)} />
          <NumberField label="Fibrinogen" value={i.fibrinogen} unit="mg/dL" onChange={(v) => set('fibrinogen')(v)} />
          <NumberField label="GCS" value={i.gcs} min={3} max={15} onChange={(v) => set('gcs')(Math.max(3, Math.min(15, Math.round(v || 3))))} />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <Segmented size="sm" value={useSf ? 'sf' : 'pf'} onChange={(v) => setUseSf(v === 'sf')} options={[{ value: 'pf', label: 'PaO2/FiO2' }, { value: 'sf', label: 'SpO2/FiO2' }]} />
          <div className="w-40">
            {useSf ? <NumberField label="SpO2/FiO2 (SpO2 ≤97%)" value={i.sf ?? 400} onChange={(v) => set('sf')(v)} /> : <NumberField label="PaO2/FiO2" value={i.pf ?? 400} onChange={(v) => set('pf')(v)} />}
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Toggle label="Any respiratory support" checked={i.anyRespSupport} onChange={set('anyRespSupport')} />
          <Toggle label="Invasive mechanical ventilation" checked={i.imv} onChange={set('imv')} />
          <Toggle label="Bilateral fixed pupils" checked={i.fixedPupils} onChange={set('fixedPupils')} />
        </div>
        <p className="text-xs text-muted-foreground">MAP thresholds for this age: ≥{r.band.ok} scores 0, {r.band.mid}–{r.band.ok - 1} scores 1, &lt;{r.band.mid} scores 2.</p>
      </div>
      <div className="space-y-3">
        <OrganRing total={r.total} max={3} totalLabel="Phoenix" organs={Object.entries(r.organs).map(([k, v]) => ({ name: k, pts: v.pts, color: ORGAN_COLORS[k] }))} />
        <div className={cn('rounded-lg border p-3 text-center text-sm font-semibold', r.shock ? 'border-rose-500/60 bg-rose-500/10 text-rose-300' : r.sepsis ? 'border-amber-500/60 bg-amber-500/10 text-amber-300' : 'border-border text-muted-foreground')}>
          {r.shock ? 'Septic shock (≥2 points, ≥1 cardiovascular)' : r.sepsis ? 'Sepsis (≥2 points with suspected infection)' : 'Does not meet Phoenix sepsis'}
        </div>
        <Why organs={r.organs} />
        <Cite ids={['phoenix']} />
      </div>
    </div>
  );
}

export function DicCalc() {
  const [d, setD] = useState<DicInput>({ plt: 72, ddimer: 'strong', ptProlongSec: 4, fibrinogenGL: 2.1 });
  const [s, setS] = useState({ plt: 95, inr: 1.5, sofa4: 3 });
  const rd = isthDic(d);
  const rs = sic(s);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="panel space-y-3 p-4">
        <div className="flex items-center justify-between"><div className="font-semibold">ISTH overt DIC</div><Cite ids={['isthdic']} /></div>
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="Platelets" value={d.plt} unit="×10³/µL" onChange={(v) => setD({ ...d, plt: v })} />
          <NumberField label="PT prolongation" value={d.ptProlongSec} step={0.5} unit="s" onChange={(v) => setD({ ...d, ptProlongSec: v })} />
          <NumberField label="Fibrinogen" value={d.fibrinogenGL} step={0.1} unit="g/L" onChange={(v) => setD({ ...d, fibrinogenGL: v })} />
        </div>
        <div><div className="mb-1 text-xs text-muted-foreground">D-dimer / fibrin marker</div><Segmented size="sm" value={d.ddimer} onChange={(v) => setD({ ...d, ddimer: v })} options={[{ value: 'none', label: 'No rise' }, { value: 'moderate', label: 'Moderate' }, { value: 'strong', label: 'Strong' }]} /></div>
        <ScoreBar parts={rd.parts} total={rd.total} threshold={5} max={8} label={rd.overt ? 'Overt DIC (≥5)' : 'Not overt DIC; repeat in 1–2 days if suspected'} positive={rd.overt} />
      </div>
      <div className="panel space-y-3 p-4">
        <div className="flex items-center justify-between"><div className="font-semibold">Sepsis-induced coagulopathy (SIC)</div><Cite ids={['sic2019']} /></div>
        <div className="grid grid-cols-3 gap-3">
          <NumberField label="Platelets" value={s.plt} onChange={(v) => setS({ ...s, plt: v })} />
          <NumberField label="INR" value={s.inr} step={0.1} onChange={(v) => setS({ ...s, inr: v })} />
          <NumberField label="SOFA (4 organs)" value={s.sofa4} onChange={(v) => setS({ ...s, sofa4: v })} />
        </div>
        <ScoreBar parts={rs.parts} total={rs.total} threshold={4} max={6} label={rs.positive ? 'SIC present (≥4, platelets+INR >2)' : 'SIC criteria not met'} positive={rs.positive} />
        <p className="text-xs text-muted-foreground">SOFA here = respiratory + cardiovascular + hepatic + renal, capped at 2 points.</p>
      </div>
    </div>
  );
}

function ScoreBar({ parts, total, threshold, max, label, positive }: { parts: Record<string, number>; total: number; threshold: number; max: number; label: string; positive: boolean }) {
  const colors = ['#f472b6', '#a78bfa', '#38bdf8', '#fbbf24'];
  return (
    <div className="space-y-2">
      <div className="relative flex h-6 overflow-hidden rounded-md bg-secondary">
        {Object.entries(parts).map(([k, v], i) => v > 0 && <div key={k} title={`${k}: ${v}`} className="h-full transition-all" style={{ width: `${(v / max) * 100}%`, background: colors[i] }} />)}
        <div className="absolute top-0 h-full w-0.5 bg-white/80" style={{ left: `${(threshold / max) * 100}%` }} />
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {Object.entries(parts).map(([k, v], i) => <span key={k} className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm" style={{ background: colors[i] }} />{k}: <b className="num text-foreground">{v}</b></span>)}
      </div>
      <div className={cn('rounded-md px-3 py-2 text-sm font-semibold', positive ? 'bg-rose-500/15 text-rose-300' : 'bg-secondary text-muted-foreground')}>Score {total}: {label}</div>
    </div>
  );
}

export function KdigoCalc() {
  const [i, setI] = useState<KdigoInput>({ baseCr: 0.8, cr: 1.7, rise48h: 0.9, uo: 'lt05_ge12', rrt: false });
  const r = kdigo(i);
  const colors = ['#34d399', '#fbbf24', '#fb923c', '#f43f5e'];
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <NumberField label="Baseline creatinine" value={i.baseCr} step={0.1} unit="mg/dL" onChange={(v) => setI({ ...i, baseCr: v })} />
        <NumberField label="Current creatinine" value={i.cr} step={0.1} unit="mg/dL" onChange={(v) => setI({ ...i, cr: v })} />
        <NumberField label="Rise within 48 h" value={i.rise48h} step={0.1} unit="mg/dL" onChange={(v) => setI({ ...i, rise48h: v })} />
      </div>
      <Segmented size="sm" value={i.uo} onChange={(v) => setI({ ...i, uo: v })} options={[{ value: 'normal', label: 'UO normal' }, { value: 'lt05_6to12', label: '<0.5 6–12 h' }, { value: 'lt05_ge12', label: '<0.5 ≥12 h' }, { value: 'lt03_ge24', label: '<0.3 ≥24 h' }, { value: 'anuria_ge12', label: 'anuria ≥12 h' }]} />
      <Toggle label="Renal replacement therapy started" checked={i.rrt} onChange={(v) => setI({ ...i, rrt: v })} />
      <div className="grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((s) => (
          <div key={s} className={cn('rounded-md py-2 text-center text-sm font-semibold transition-all', r.stage === s ? 'scale-105 text-slate-900' : 'bg-secondary text-muted-foreground')} style={r.stage === s ? { background: colors[s] } : undefined}>{s === 0 ? 'No AKI' : `Stage ${s}`}</div>
        ))}
      </div>
      <div className="text-sm text-muted-foreground">Creatinine: stage {r.crStage} ({r.crWhy}) · Urine output: stage {r.uoStage}. Stage by the worse criterion. <Cite ids={['kdigo2012']} /></div>
    </div>
  );
}

export function OxyIndexCalc() {
  const [v, setV] = useState({ fio2: 60, mapaw: 16, pao2: 55, spo2: 88 });
  const o = oi(v.fio2 / 100, v.mapaw, v.pao2);
  const s = osi(v.fio2 / 100, v.mapaw, v.spo2);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <NumberField label="FiO2" value={v.fio2} unit="%" onChange={(x) => setV({ ...v, fio2: x })} />
        <NumberField label="Mean airway pressure" value={v.mapaw} unit="cmH2O" onChange={(x) => setV({ ...v, mapaw: x })} />
        <NumberField label="PaO2" value={v.pao2} unit="mmHg" onChange={(x) => setV({ ...v, pao2: x })} />
        <NumberField label="SpO2 (≤97%)" value={v.spo2} unit="%" onChange={(x) => setV({ ...v, spo2: x })} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Oxygenation index" value={fmt(o, 1)} tone={o >= 16 ? 'bad' : 'warn'} hint={o >= 16 ? 'Severe PARDS (≥16)' : 'Mild–moderate PARDS (<16)'} />
        <Stat label="Oxygen saturation index" value={fmt(s, 1)} tone={s >= 12 ? 'bad' : 'warn'} hint={s >= 12 ? 'Severe PARDS (≥12)' : 'Mild–moderate PARDS (<12)'} />
      </div>
      <Cite ids={['palicc2']} />
    </div>
  );
}

export function UrineIndexCalc() {
  const [v, setV] = useState({ uNa: 15, pNa: 138, uCr: 80, pCr: 2.1, uUrea: 400, pUrea: 50 });
  const fn = fena(v.uNa, v.pCr, v.pNa, v.uCr);
  const fu = feurea(v.uUrea, v.pCr, v.pUrea, v.uCr);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <NumberField label="Urine Na" value={v.uNa} unit="mmol/L" onChange={(x) => setV({ ...v, uNa: x })} />
        <NumberField label="Plasma Na" value={v.pNa} unit="mmol/L" onChange={(x) => setV({ ...v, pNa: x })} />
        <NumberField label="Urine creatinine" value={v.uCr} unit="mg/dL" onChange={(x) => setV({ ...v, uCr: x })} />
        <NumberField label="Plasma creatinine" value={v.pCr} step={0.1} unit="mg/dL" onChange={(x) => setV({ ...v, pCr: x })} />
        <NumberField label="Urine urea N" value={v.uUrea} unit="mg/dL" onChange={(x) => setV({ ...v, uUrea: x })} />
        <NumberField label="Plasma urea N" value={v.pUrea} unit="mg/dL" onChange={(x) => setV({ ...v, pUrea: x })} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="FENa" value={fmt(fn, 2)} unit="%" hint={fn < 1 ? '<1%: sodium avid' : '>2%: tubular loss of Na'} />
        <Stat label="FEUrea" value={fmt(fu, 1)} unit="%" hint={fu < 35 ? '<35%: sodium avid (usable on diuretics)' : '>50%: suggests tubular injury'} />
      </div>
      <p className="text-xs text-muted-foreground">Sodium avidity is not the same as "needs fluid": early sepsis-associated AKI, contrast, heme pigment, heart failure and cirrhosis can all give a low FENa. <Cite ids={['saaki']} /></p>
    </div>
  );
}

export function PbwCalc() {
  const [h, setH] = useState(170);
  const [male, setMale] = useState(true);
  const w = pbw(h, male);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-36"><NumberField label="Height" value={h} unit="cm" onChange={setH} /></div>
        <Segmented size="sm" value={male ? 'm' : 'f'} onChange={(v) => setMale(v === 'm')} options={[{ value: 'm', label: 'Male' }, { value: 'f', label: 'Female' }]} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="PBW" value={fmt(w, 1)} unit="kg" />
        <Stat label="4 mL/kg" value={fmt(w * 4, 0)} unit="mL" />
        <Stat label="6 mL/kg" value={fmt(w * 6, 0)} unit="mL" tone="good" />
        <Stat label="8 mL/kg" value={fmt(w * 8, 0)} unit="mL" />
      </div>
      <Cite ids={['arma']} />
    </div>
  );
}
