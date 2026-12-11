// Scoring functions. Each one returns points plus the rule that produced them,
// so the UI can show *why* a point was given.

export type Pts = { pts: number; why: string };

/* ---------------- SOFA-2 (JAMA 2025) ---------------- */
export type Sofa2Input = {
  gcs: number; // 3-15 (use last pre-sedation value if sedated)
  deliriumDrug: boolean;
  pf: number; // PaO2/FiO2 mmHg
  advancedResp: boolean; // HFNC, CPAP/BiPAP, NIV or invasive ventilation
  ecmo: boolean;
  map: number;
  neEpi: number; // norepinephrine + epinephrine, µg/kg/min (base)
  otherVaso: boolean; // any other vasopressor or inotrope
  mcs: boolean; // mechanical circulatory support
  bili: number; // mg/dL
  cr: number; // mg/dL
  uo: 'normal' | 'lt05_6to12' | 'lt05_ge12' | 'lt03_ge24' | 'anuria_ge12';
  rrt: boolean; // receiving or meeting criteria for RRT
  plt: number; // x10^3/µL
};

export function sofa2Brain(i: Sofa2Input): Pts {
  const g = i.gcs;
  if (g <= 5) return { pts: 4, why: 'GCS 3–5' };
  if (g <= 8) return { pts: 3, why: 'GCS 6–8' };
  if (g <= 12) return { pts: 2, why: 'GCS 9–12' };
  if (g <= 14 || i.deliriumDrug) return { pts: 1, why: g <= 14 ? 'GCS 13–14' : 'on drug treatment for delirium' };
  return { pts: 0, why: 'GCS 15' };
}
export function sofa2Resp(i: Sofa2Input): Pts {
  if (i.ecmo) return { pts: 4, why: 'ECMO for respiratory failure' };
  const pf = i.pf;
  if (pf <= 75 && i.advancedResp) return { pts: 4, why: 'P/F ≤75 with advanced support' };
  if (pf <= 150 && i.advancedResp) return { pts: 3, why: 'P/F ≤150 with advanced support' };
  if (pf <= 225) return { pts: 2, why: i.advancedResp ? 'P/F ≤225' : 'P/F ≤225 (max 2 without advanced support)' };
  if (pf <= 300) return { pts: 1, why: 'P/F ≤300' };
  return { pts: 0, why: 'P/F >300' };
}
export function sofa2Cv(i: Sofa2Input, vasoUnavailable = false): Pts {
  if (i.mcs) return { pts: 4, why: 'mechanical circulatory support' };
  const d = i.neEpi;
  if (d > 0.4) return { pts: 4, why: 'NE+Epi >0.4 µg/kg/min' };
  if (d > 0.2 && i.otherVaso) return { pts: 4, why: 'NE+Epi >0.2–0.4 plus another agent' };
  if (d > 0.2) return { pts: 3, why: 'NE+Epi >0.2–0.4 µg/kg/min' };
  if (d > 0 && i.otherVaso) return { pts: 3, why: 'NE+Epi ≤0.2 plus another agent' };
  if (d > 0 || i.otherVaso) return { pts: 2, why: d > 0 ? 'NE+Epi ≤0.2 µg/kg/min' : 'other vasopressor or inotrope' };
  if (vasoUnavailable) {
    if (i.map < 40) return { pts: 4, why: 'MAP <40 (vasopressors unavailable)' };
    if (i.map < 50) return { pts: 3, why: 'MAP 40–49 (vasopressors unavailable)' };
    if (i.map < 60) return { pts: 2, why: 'MAP 50–59 (vasopressors unavailable)' };
  }
  if (i.map < 70) return { pts: 1, why: 'MAP <70 without vasoactives' };
  return { pts: 0, why: 'MAP ≥70, no vasoactives' };
}
export function sofa2Liver(i: Sofa2Input): Pts {
  const b = i.bili;
  if (b > 12) return { pts: 4, why: 'bilirubin >12 mg/dL' };
  if (b > 6) return { pts: 3, why: 'bilirubin >6–12' };
  if (b > 3) return { pts: 2, why: 'bilirubin >3–6' };
  if (b > 1.2) return { pts: 1, why: 'bilirubin >1.2–3' };
  return { pts: 0, why: 'bilirubin ≤1.2' };
}
export function sofa2Kidney(i: Sofa2Input): Pts {
  if (i.rrt) return { pts: 4, why: 'on RRT or meets criteria' };
  if (i.cr > 3.5 || i.uo === 'lt03_ge24' || i.uo === 'anuria_ge12')
    return { pts: 3, why: i.cr > 3.5 ? 'creatinine >3.5' : 'UO <0.3 mL/kg/h ≥24 h or anuria ≥12 h' };
  if (i.cr > 2.0 || i.uo === 'lt05_ge12') return { pts: 2, why: i.cr > 2 ? 'creatinine >2.0–3.5' : 'UO <0.5 mL/kg/h ≥12 h' };
  if (i.cr > 1.2 || i.uo === 'lt05_6to12') return { pts: 1, why: i.cr > 1.2 ? 'creatinine >1.2–2.0' : 'UO <0.5 mL/kg/h 6–12 h' };
  return { pts: 0, why: 'creatinine ≤1.2, normal urine output' };
}
export function sofa2Hemo(i: Sofa2Input): Pts {
  const p = i.plt;
  if (p <= 50) return { pts: 4, why: 'platelets ≤50' };
  if (p <= 80) return { pts: 3, why: 'platelets ≤80' };
  if (p <= 100) return { pts: 2, why: 'platelets ≤100' };
  if (p <= 150) return { pts: 1, why: 'platelets ≤150' };
  return { pts: 0, why: 'platelets >150' };
}
export function sofa2(i: Sofa2Input, vasoUnavailable = false) {
  const organs = {
    Brain: sofa2Brain(i),
    Respiratory: sofa2Resp(i),
    Cardiovascular: sofa2Cv(i, vasoUnavailable),
    Liver: sofa2Liver(i),
    Kidney: sofa2Kidney(i),
    Hemostasis: sofa2Hemo(i),
  };
  const total = Object.values(organs).reduce((a, b) => a + b.pts, 0);
  return { organs, total };
}

/* ---------------- Phoenix sepsis score (JAMA 2024) ---------------- */
export type PhoenixInput = {
  ageMonths: number;
  pf?: number; // PaO2/FiO2
  sf?: number; // SpO2/FiO2, only valid if SpO2 ≤97%
  imv: boolean; // invasive mechanical ventilation
  anyRespSupport: boolean; // any respiratory support (incl. O2)
  vasoactives: number; // number of vasoactive medications
  lactate: number; // mmol/L
  map: number;
  plt: number;
  inr: number;
  ddimer: number; // mg/L FEU
  fibrinogen: number; // mg/dL
  gcs: number;
  fixedPupils: boolean; // bilateral fixed pupils
};

const MAP_BANDS: [number, number, number, number][] = [
  // [ageMaxMonthsExclusive, score0 if >=, score1 low bound (>=), else 2]
  [1, 31, 17, 0],
  [12, 39, 25, 0],
  [24, 44, 31, 0],
  [60, 45, 32, 0],
  [144, 49, 36, 0],
  [216, 52, 38, 0],
];

export function phoenixMapBand(ageMonths: number) {
  const b = MAP_BANDS.find((x) => ageMonths < x[0]) ?? MAP_BANDS[MAP_BANDS.length - 1];
  return { ok: b[1], mid: b[2] };
}

export function phoenix(i: PhoenixInput) {
  // Respiratory 0-3
  let resp: Pts = { pts: 0, why: 'no qualifying hypoxemia' };
  const pf = i.pf ?? 999;
  const sf = i.sf ?? 999;
  if ((pf < 100 || sf < 148) && i.imv) resp = { pts: 3, why: 'P/F <100 or S/F <148 on IMV' };
  else if ((pf < 200 || sf < 220) && i.imv) resp = { pts: 2, why: 'P/F <200 or S/F <220 on IMV' };
  else if ((pf < 400 || sf < 292) && (i.anyRespSupport || i.imv)) resp = { pts: 1, why: 'P/F <400 or S/F <292 on any respiratory support' };

  // Cardiovascular 0-6
  let cv = 0;
  const cvWhy: string[] = [];
  if (i.vasoactives >= 2) { cv += 2; cvWhy.push('≥2 vasoactives (2)'); }
  else if (i.vasoactives === 1) { cv += 1; cvWhy.push('1 vasoactive (1)'); }
  if (i.lactate >= 11) { cv += 2; cvWhy.push('lactate ≥11 (2)'); }
  else if (i.lactate >= 5) { cv += 1; cvWhy.push('lactate 5–10.9 (1)'); }
  const band = phoenixMapBand(i.ageMonths);
  if (i.map < band.mid) { cv += 2; cvWhy.push(`MAP <${band.mid} for age (2)`); }
  else if (i.map < band.ok) { cv += 1; cvWhy.push(`MAP ${band.mid}–${band.ok - 1} for age (1)`); }

  // Coagulation 0-2 (1 point each, max 2)
  const coagHits: string[] = [];
  if (i.plt < 100) coagHits.push('platelets <100');
  if (i.inr > 1.3) coagHits.push('INR >1.3');
  if (i.ddimer > 2) coagHits.push('D-dimer >2 mg/L FEU');
  if (i.fibrinogen < 100) coagHits.push('fibrinogen <100 mg/dL');
  const coag = Math.min(2, coagHits.length);

  // Neuro 0-2
  let neuro: Pts = { pts: 0, why: 'GCS >10, pupils reactive' };
  if (i.fixedPupils) neuro = { pts: 2, why: 'bilateral fixed pupils' };
  else if (i.gcs <= 10) neuro = { pts: 1, why: 'GCS ≤10' };

  const organs = {
    Respiratory: resp,
    Cardiovascular: { pts: cv, why: cvWhy.join(', ') || 'no qualifying findings' },
    Coagulation: { pts: coag, why: coagHits.join(', ') || 'no qualifying findings' },
    Neurologic: neuro,
  };
  const total = resp.pts + cv + coag + neuro.pts;
  return { organs, total, sepsis: total >= 2, shock: total >= 2 && cv >= 1, band };
}

/* ---------------- ISTH overt DIC (2001) ---------------- */
export type DicInput = { plt: number; ddimer: 'none' | 'moderate' | 'strong'; ptProlongSec: number; fibrinogenGL: number };
export function isthDic(i: DicInput) {
  const plt = i.plt < 50 ? 2 : i.plt <= 100 ? 1 : 0;
  const dd = i.ddimer === 'strong' ? 3 : i.ddimer === 'moderate' ? 2 : 0;
  const pt = i.ptProlongSec > 6 ? 2 : i.ptProlongSec >= 3 ? 1 : 0;
  const fib = i.fibrinogenGL < 1 ? 1 : 0;
  const total = plt + dd + pt + fib;
  return { parts: { Platelets: plt, 'Fibrin marker (D-dimer)': dd, 'PT prolongation': pt, Fibrinogen: fib }, total, overt: total >= 5 };
}

/* ---------------- Sepsis-induced coagulopathy (Iba 2017/2019) ---------------- */
export type SicInput = { plt: number; inr: number; sofa4: number };
export function sic(i: SicInput) {
  const plt = i.plt < 100 ? 2 : i.plt < 150 ? 1 : 0;
  const inr = i.inr > 1.4 ? 2 : i.inr > 1.2 ? 1 : 0;
  const sofa = i.sofa4 >= 2 ? 2 : i.sofa4 >= 1 ? 1 : 0;
  const total = plt + inr + sofa;
  return { parts: { Platelets: plt, INR: inr, 'SOFA (resp+CV+liver+kidney)': sofa }, total, positive: total >= 4 && plt + inr >= 3 };
}

/* ---------------- KDIGO 2012 AKI stage ---------------- */
export type KdigoInput = {
  baseCr: number;
  cr: number;
  rise48h: number; // mg/dL rise within 48 h
  uo: 'normal' | 'lt05_6to12' | 'lt05_ge12' | 'lt03_ge24' | 'anuria_ge12';
  rrt: boolean;
  pediatricEgfrLt35?: boolean;
};
export function kdigo(i: KdigoInput) {
  const ratio = i.cr / Math.max(0.05, i.baseCr);
  let crStage = 0;
  let crWhy = 'no creatinine criterion met';
  if (i.rrt || ratio >= 3 || i.cr >= 4 || i.pediatricEgfrLt35) {
    crStage = 3;
    crWhy = i.rrt ? 'RRT started' : ratio >= 3 ? `creatinine ${ratio.toFixed(1)}× baseline` : i.cr >= 4 ? 'creatinine ≥4.0 mg/dL' : 'age <18 y with eGFR <35';
  } else if (ratio >= 2) { crStage = 2; crWhy = `creatinine ${ratio.toFixed(1)}× baseline`; }
  else if (ratio >= 1.5 || i.rise48h >= 0.3) { crStage = 1; crWhy = ratio >= 1.5 ? `creatinine ${ratio.toFixed(1)}× baseline` : 'rise ≥0.3 mg/dL within 48 h'; }
  const uoStage = { normal: 0, lt05_6to12: 1, lt05_ge12: 2, lt03_ge24: 3, anuria_ge12: 3 }[i.uo];
  const stage = Math.max(crStage, uoStage);
  return { stage, crStage, uoStage, crWhy, ratio };
}

/* ---------------- Oxygenation indices ---------------- */
export const oi = (fio2: number, mapaw: number, pao2: number) => (fio2 * mapaw * 100) / pao2; // FiO2 as fraction
export const osi = (fio2: number, mapaw: number, spo2: number) => (fio2 * mapaw * 100) / spo2;

/* ---------------- Urine indices ---------------- */
export const fena = (uNa: number, pCr: number, pNa: number, uCr: number) => (100 * uNa * pCr) / (pNa * uCr);
export const feurea = (uUrea: number, pCr: number, pUrea: number, uCr: number) => (100 * uUrea * pCr) / (pUrea * uCr);

/* ---------------- Predicted body weight (ARDSNet) ---------------- */
export const pbw = (heightCm: number, male: boolean) => (male ? 50 : 45.5) + 0.91 * (heightCm - 152.4);
