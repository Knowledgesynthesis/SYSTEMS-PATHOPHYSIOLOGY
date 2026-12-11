// Physiology models. The oxygen and pressure-volume equations are textbook
// physiology. The circuit and kinetics models use simplified coefficients
// chosen to reproduce the direction and rough size of real changes; they are
// teaching models, not patient predictors.
import { clamp } from './utils';

/* ---------- Oxygen delivery ---------- */
export function oxygen(hb: number, sao2: number, pao2: number, co: number, vo2: number) {
  const cao2 = 1.34 * hb * (sao2 / 100) + 0.003 * pao2; // mL O2/dL
  const do2 = co * cao2 * 10; // mL/min
  const maxEr = 0.7;
  const demandEr = vo2 / do2;
  const supplyDependent = demandEr > maxEr;
  const vo2Actual = supplyDependent ? do2 * maxEr : vo2;
  const o2er = vo2Actual / do2;
  const svo2 = clamp(sao2 * (1 - o2er), 5, 100);
  const deficit = supplyDependent ? vo2 - vo2Actual : 0;
  return { cao2, do2, o2er, svo2, vo2Actual, supplyDependent, deficit, dissolvedShare: (0.003 * pao2) / cao2 };
}

/* ---------- Pressure-volume loop (time-varying elastance) ---------- */
export type PvParams = { edv: number; ees: number; ea: number; stiff: number; v0?: number };
export function edpvr(v: number, stiff: number, v0 = 10) {
  return 0.6 * (Math.exp(stiff * (v - v0)) - 1);
}
export function pvLoop(p: PvParams) {
  const v0 = p.v0 ?? 10;
  const edp = edpvr(p.edv, p.stiff, v0);
  const esv = (p.ees * v0 + p.ea * p.edv) / (p.ees + p.ea);
  const sv = p.edv - esv;
  const esp = p.ea * sv;
  const ef = sv / p.edv;
  const dbp = esp * 0.62;
  const map = dbp + (esp - dbp) / 3;
  return { edp, esv, sv, esp, ef, dbp, map, edv: p.edv, v0 };
}
/** Points around the loop, starting at end-diastole, counter-clockwise. */
export function pvLoopPath(p: PvParams, n = 120) {
  const r = pvLoop(p);
  const pts: [number, number][] = [];
  const seg = Math.floor(n / 4);
  // isovolumic contraction
  for (let i = 0; i <= seg; i++) pts.push([r.edv, r.edp + ((r.dbp - r.edp) * i) / seg]);
  // ejection: pressure rises to a peak, then falls to end-systolic pressure
  const peak = Math.max(r.esp * 1.08, r.dbp + 5);
  for (let i = 1; i <= seg; i++) {
    const t = i / seg;
    const v = r.edv - r.sv * t;
    const pr = t < 0.4 ? r.dbp + (peak - r.dbp) * Math.sin((t / 0.4) * (Math.PI / 2)) : peak + (r.esp - peak) * ((t - 0.4) / 0.6) ** 1.5;
    pts.push([v, pr]);
  }
  // isovolumic relaxation
  const esvP = edpvr(r.esv, p.stiff, r.v0);
  for (let i = 1; i <= seg; i++) pts.push([r.esv, r.esp + ((esvP - r.esp) * i) / seg]);
  // filling along EDPVR
  for (let i = 1; i <= seg; i++) {
    const v = r.esv + ((r.edv - r.esv) * i) / seg;
    pts.push([v, edpvr(v, p.stiff, r.v0)]);
  }
  return { pts, ...r };
}
/** Frank-Starling curve: stroke volume vs end-diastolic pressure at fixed contractility/afterload. */
export function starlingCurve(p: Omit<PvParams, 'edv'>) {
  const out: { edp: number; sv: number }[] = [];
  for (let edv = 40; edv <= 260; edv += 4) {
    const r = pvLoop({ ...p, edv });
    if (r.edp > 40) break;
    out.push({ edp: r.edp, sv: r.sv });
  }
  return out;
}

/* ---------- Circulation (shock circuit) ---------- */
export type CircuitIn = {
  volume: number; // 1 = euvolemic
  contractility: number; // 1 = normal
  tone: number; // 1 = normal SVR
  obstruction: number; // 0..1 (tamponade, massive PE, tension PTX)
  hb?: number;
  sao2?: number;
  hrDrive?: number; // extra HR from drugs
};
export function circuit(c: CircuitIn) {
  const hb = c.hb ?? 13;
  const sao2 = c.sao2 ?? 97;
  const pre = Math.min(c.volume, 1.2) ** 1.25 * (c.volume > 1.2 ? 1 - (c.volume - 1.2) * 0.15 * (1.1 - c.contractility) : 1);
  const afterloadPenalty = clamp(1 - 0.22 * (c.tone - 1) * (1.25 - c.contractility), 0.5, 1.15);
  const svBase = 72 * pre * c.contractility ** 0.85 * afterloadPenalty * (1 - 0.75 * c.obstruction);
  const svr = 1250 * c.tone;
  const cvp = clamp(3 + 11 * (c.volume - 0.75) + 14 * c.obstruction + 10 * Math.max(0, 0.85 - c.contractility) * c.volume, 0, 26);
  let hr = 75;
  let map = 0;
  let co = 0;
  for (let k = 0; k < 40; k++) {
    co = (Math.max(svBase, 8) * hr) / 1000;
    map = (co * svr) / 80 + cvp;
    const target = clamp(75 + Math.max(0, 88 - map) * 1.6 + (c.hrDrive ?? 0), 55, 165);
    hr = 0.7 * hr + 0.3 * target; // damped baroreflex
  }
  // diastolic filling time shortens at high HR, trimming SV a little
  const sv = Math.max(svBase, 8) * (hr > 120 ? 1 - (hr - 120) * 0.004 : 1);
  co = (sv * hr) / 1000;
  map = (co * svr) / 80 + cvp;
  const sbp = map + (sv / 72) * 30;
  const dbp = map - (sv / 72) * 15;
  const vo2 = 250;
  const ox = oxygen(hb, sao2, 90, co, vo2);
  // distributive shock: microcirculatory shunting lowers extraction -> SvO2 stays high
  const shunt = clamp((0.75 - c.tone) * 1.2, 0, 0.45);
  const o2erEff = ox.o2er * (1 - shunt);
  const svo2 = clamp(sao2 * (1 - o2erEff), 10, 92);
  const lactateTarget = clamp(1 + Math.max(0, ox.o2er - 0.4) * 14 + ox.deficit / 25 + shunt * 6, 0.7, 18);
  const pcwp = clamp(cvp * 0.9 + Math.max(0, 1 - c.contractility) * 18 * c.volume - c.obstruction * 6, 2, 38);
  return { sv, hr, co, ci: co / 1.9, svr, map, sbp, dbp, cvp, pcwp, svo2, do2: ox.do2, o2er: ox.o2er, lactateTarget, shockIndex: hr / Math.max(sbp, 1) };
}

/* ---------- Creatinine kinetics ---------- */
// One-compartment model: V = total body water. Production fixed at steady-state
// baseline; excretion = GFR x creatinine.
export function creatinineCourse(opts: {
  weightKg: number;
  baseCr: number;
  baseGfr: number; // mL/min
  newGfrPct: number; // % of baseline after injury
  hours: number;
  fluidL?: number; // net positive fluid balance added at time 0
  recoverAtH?: number; // hour GFR returns to baseline
}) {
  const vL0 = 0.6 * opts.weightKg;
  const vL = vL0 + (opts.fluidL ?? 0);
  const prodMgPerH = (opts.baseGfr * 0.06) * opts.baseCr * 10; // mL/min*60/100 dL -> dL/h * mg/dL
  let amount = opts.baseCr * vL0 * 10; // mg
  const out: { h: number; cr: number; gfr: number }[] = [];
  const dt = 0.5;
  for (let t = 0; t <= opts.hours + 1e-9; t += dt) {
    const gfr = opts.recoverAtH !== undefined && t >= opts.recoverAtH ? opts.baseGfr : (opts.baseGfr * opts.newGfrPct) / 100;
    const cr = amount / (vL * 10);
    if (Math.abs(t - Math.round(t)) < 1e-6) out.push({ h: Math.round(t), cr, gfr });
    const excr = gfr * 0.06 * cr * 10 * dt;
    amount += prodMgPerH * dt - excr;
  }
  return out;
}
