// Cascade Lab: an hour-by-hour teaching model of how one failing organ drags
// the others down. Coefficients are invented to show direction and timing,
// not to predict a real patient.
import { circuit } from './models';
import { clamp } from './utils';
import { sofa2 } from './scores';

export type ScenarioId = 'septic' | 'cardiogenic' | 'hemorrhagic';

export type Actions = {
  antibiotics: boolean;
  sourceControl: boolean;
  ne: number; // norepinephrine µg/kg/min
  inotrope: boolean;
  revasc: boolean;
  hemorrhageControl: boolean;
  lpv: boolean; // intubated with lung-protective settings
  titrate: boolean; // titrate norepinephrine to MAP 65-70
  intubated: boolean;
};

export type SimState = {
  t: number;
  scenario: ScenarioId;
  infection: number;
  inflammation: number;
  volume: number;
  tone: number;
  contractility: number;
  ischemia: number;
  bleedRate: number;
  lungInjury: number;
  atn: number;
  liverHit: number;
  ast: number;
  bili: number;
  plt: number;
  inr: number;
  cr: number;
  lactate: number;
  hb: number;
  crystalloidL: number;
  bloodU: number;
  coagDilution: number;
  actions: Actions;
  log: { t: number; text: string; kind: 'action' | 'event' }[];
};

export type Derived = ReturnType<typeof derive>;

const baseActions: Actions = { antibiotics: false, sourceControl: false, ne: 0, inotrope: false, revasc: false, hemorrhageControl: false, lpv: false, intubated: false, titrate: false };

export function initial(s: ScenarioId): SimState {
  const common = { t: 0, scenario: s, ischemia: 0, bleedRate: 0, atn: 0, liverHit: 0, ast: 30, bili: 0.8, inr: 1.1, cr: 0.9, hb: 13.5, crystalloidL: 0, bloodU: 0, coagDilution: 0, actions: { ...baseActions }, log: [] as SimState['log'] };
  if (s === 'septic')
    return { ...common, infection: 0.6, inflammation: 0.5, volume: 0.8, tone: 0.55, contractility: 0.92, lungInjury: 0.25, plt: 185, lactate: 3.0 };
  if (s === 'cardiogenic')
    return { ...common, infection: 0, inflammation: 0.05, volume: 1.08, tone: 1.35, contractility: 0.42, ischemia: 1, lungInjury: 0.05, plt: 240, lactate: 2.4 };
  return { ...common, infection: 0, inflammation: 0.1, volume: 0.68, tone: 1.35, contractility: 1, bleedRate: 0.05, lungInjury: 0.02, plt: 210, lactate: 3.6, hb: 10.5 };
}

export function derive(s: SimState) {
  const a = s.actions;
  const toneEff = s.tone + a.ne * 1.5;
  const contrEff = s.contractility + (a.inotrope ? 0.25 : 0);
  const fio2 = a.intubated ? 0.6 : 0.4;
  // lung: P/F falls with injury and with hydrostatic edema (high left filling pressure)
  const pre = circuit({ volume: s.volume, contractility: contrEff, tone: toneEff, obstruction: 0, hb: s.hb, sao2: 95, hrDrive: (a.inotrope ? 12 : 0) + a.ne * 15 });
  const edema = clamp((pre.pcwp - 18) / 14, 0, 0.6);
  const peep = a.intubated ? (a.lpv ? 0.18 : 0.08) : 0;
  const pf = clamp(470 * (1 - 0.82 * s.lungInjury) * (1 - edema) * (1 + peep), 45, 520);
  const pao2 = pf * fio2;
  const sao2 = clamp(100 - 100 * Math.exp(-pao2 / 26), 50, 99);
  const hemo = circuit({ volume: s.volume, contractility: contrEff, tone: toneEff, obstruction: 0, hb: s.hb, sao2, hrDrive: (a.inotrope ? 12 : 0) + a.ne * 15 });
  const rpp = hemo.map - hemo.cvp;
  const gfr = clamp(100 * clamp((rpp - 25) / 40, 0, 1) * (1 - s.atn) * (1 - 0.25 * s.inflammation), 2, 120);
  const uo = clamp((gfr / 100) * 1.1 * (s.volume > 0.8 ? 1 : s.volume / 0.8), 0, 2.5); // mL/kg/h
  const gcs = Math.round(clamp(15 - Math.max(0, (65 - hemo.map) / 6) - 3 * Math.max(0, s.inflammation - 0.4) - (sao2 < 85 ? 2 : 0) - (s.lactate > 6 ? 1 : 0), 3, 15));
  const uoBand = uo < 0.05 ? 'anuria_ge12' : uo < 0.3 ? 'lt03_ge24' : uo < 0.5 ? 'lt05_ge12' : 'normal';
  const sofa = sofa2({ gcs, deliriumDrug: false, pf, advancedResp: a.intubated || pf < 250, ecmo: false, map: hemo.map, neEpi: a.ne, otherVaso: a.inotrope, mcs: false, bili: s.bili, cr: s.cr, uo: uoBand as never, rrt: false, plt: s.plt });
  return { hemo, pf, sao2, rpp, gfr, uo, gcs, sofa, fio2, edema, toneEff, contrEff };
}

const log = (s: SimState, text: string, kind: 'action' | 'event' = 'event') => s.log.push({ t: s.t, text, kind });

export function step(prev: SimState): SimState {
  const s: SimState = { ...prev, actions: { ...prev.actions }, log: [...prev.log] };
  const a = s.actions;
  const d = derive(prev);
  const h = d.hemo;

  // infection & inflammation
  if (s.scenario === 'septic') {
    const kill = (a.antibiotics ? 0.09 : 0) + (a.sourceControl ? 0.06 : 0);
    s.infection = clamp(s.infection + 0.035 * s.infection * (1 - s.infection) * 2 - kill * s.infection, 0, 1);
  }
  const inflTarget = clamp(s.infection * 1.1 + 0.25 * Math.max(0, s.lactate - 4) / 6 + (s.scenario === 'hemorrhagic' ? 0.15 * (1 - s.volume) : 0), 0, 1);
  s.inflammation = clamp(s.inflammation + (inflTarget - s.inflammation) * 0.18, 0, 1);

  // vascular tone: vasoplegia follows inflammation; recovers as it settles
  // baroreflex vasoconstriction when MAP is low, minus inflammatory vasoplegia
  const baro = clamp(1 + (82 - (h.map - a.ne * 30)) * 0.012, 0.85, 1.45);
  const toneTarget = baro - (s.scenario === 'septic' ? 0.75 : 0.35) * s.inflammation;
  s.tone = clamp(s.tone + (toneTarget - s.tone) * 0.2, 0.3, 1.6);

  // capillary leak drains intravascular volume; bleeding too
  const leak = 0.018 * s.inflammation ** 1.5 + 0.05 * s.inflammation * Math.max(0, s.volume - 0.9);
  s.volume -= leak;
  if (s.scenario === 'hemorrhagic' && !a.hemorrhageControl) {
    const bleed = s.bleedRate * (1 + Math.max(0, (h.map - 70) / 35)); // higher pressure, faster bleeding
    s.volume -= bleed;
    s.hb = clamp(s.hb - bleed * 5, 4, 16);
  }
  s.volume = clamp(s.volume, 0.3, 1.6);

  // heart
  if (s.scenario === 'cardiogenic') {
    if (a.revasc) {
      s.ischemia = clamp(s.ischemia - 0.25, 0, 1);
      s.contractility = clamp(s.contractility + 0.02, 0, 0.8);
    } else s.contractility = clamp(s.contractility - 0.014 * s.ischemia - (h.map < 65 ? 0.01 : 0), 0.18, 1);
  } else {
    const septicCm = 1 - 0.3 * s.inflammation;
    s.contractility = clamp(s.contractility + (septicCm - s.contractility) * 0.15, 0.3, 1.1);
  }

  // lung
  const lungHit = 0.035 * s.inflammation * (s.scenario === 'septic' ? 1.2 : 0.6) + (a.intubated && !a.lpv ? 0.02 : 0) + (s.crystalloidL > 4 ? 0.006 * (s.crystalloidL - 4) : 0);
  const lungHeal = s.inflammation < 0.25 ? 0.02 * (a.lpv ? 1.4 : 1) : 0;
  s.lungInjury = clamp(s.lungInjury + lungHit * (1 - s.lungInjury) - lungHeal * s.lungInjury, 0, 0.95);

  // kidney: low perfusion pressure, venous congestion and inflammation cause tubular injury
  const lowRpp = Math.max(0, (62 - d.rpp) / 22);
  const congestion = Math.max(0, (h.cvp - 14) / 10);
  s.atn = clamp(s.atn + 0.03 * lowRpp + 0.02 * congestion + 0.012 * Math.max(0, s.inflammation - 0.3) - (d.rpp > 65 && s.inflammation < 0.3 ? 0.008 : 0), 0, 0.97);
  // creatinine kinetics (70 kg, baseline GFR 100 mL/min, baseline Cr 0.9)
  const V = 42 + s.crystalloidL * 0.5; // L
  const prod = 100 * 0.6 * 0.9; // mg/h
  const amount = s.cr * V * 10 + prod - d.gfr * 0.6 * s.cr;
  s.cr = clamp(amount / (V * 10), 0.3, 12);

  // liver: hypoxic hepatitis needs low flow, congestion or hypoxemia
  const hypox = Math.max(0, (60 - h.map) / 15) + Math.max(0, (h.cvp - 15) / 8) + Math.max(0, (85 - d.sao2) / 15);
  s.liverHit = clamp(s.liverHit + 0.06 * hypox - 0.02, 0, 1);
  s.ast = clamp(s.ast + 420 * hypox * (1 - s.liverHit * 0.3) - (s.ast - 30) * 0.04, 15, 12000); // AST half-life ~17 h
  s.bili = clamp(s.bili + 0.035 * s.inflammation + 0.02 * s.liverHit - (s.inflammation < 0.2 ? 0.02 : 0), 0.3, 25);

  // coagulation: consumption with inflammation, dilution with crystalloid, factor loss with bleeding
  const consume = 9 * s.inflammation ** 1.4;
  s.plt = clamp(s.plt - consume - (s.scenario === 'hemorrhagic' && !a.hemorrhageControl ? 6 : 0) + (250 - s.plt) * 0.01, 5, 450);
  s.inr = clamp(1.1 + 0.9 * s.inflammation ** 2 + 0.8 * s.liverHit + s.coagDilution + (s.scenario === 'hemorrhagic' ? 0.5 * Math.max(0, 0.85 - s.volume) : 0), 0.9, 6);

  // lactate moves toward the level set by perfusion and adrenergic drive; liver clears it
  const lacTarget = h.lactateTarget + 2 * s.inflammation + Math.max(0, (65 - h.map) / 6) + (a.ne > 0.3 ? 0.5 : 0) + Math.max(0, 9 - s.hb) * 0.5;
  const clearance = 0.25 * (1 - 0.6 * s.liverHit);
  s.lactate = clamp(s.lactate + (lacTarget - s.lactate) * clearance, 0.6, 20);

  // nurse-style titration of norepinephrine toward MAP 65-70
  if (a.titrate) {
    const m = derive(s).hemo.map;
    if (m < 65) a.ne = clamp(+(a.ne + 0.05).toFixed(2), 0, 1);
    else if (m > 72 && a.ne > 0) a.ne = clamp(+(a.ne - 0.03).toFixed(2), 0, 1);
  }
  s.t += 1;

  // events
  const nd = derive(s);
  if (prev.cr < 1.35 && s.cr >= 1.35) log(s, 'Creatinine ≥1.5× baseline: KDIGO stage 1 AKI.');
  if (prev.ast < 1000 && s.ast >= 1000) log(s, 'AST >1000: hypoxic hepatitis from low flow and/or venous congestion.');
  if (d.pf > 300 && nd.pf <= 300) log(s, 'P/F ≤300: hypoxemic respiratory failure (ARDS if bilateral and not mainly cardiac).');
  if (d.pf > 150 && nd.pf <= 150) log(s, 'P/F ≤150: severe range. In ARDS, prone positioning for ≥12 h/day improves survival.');
  if (prev.plt >= 100 && s.plt < 100) log(s, 'Platelets <100: consumptive coagulopathy is building.');
  if (h.map >= 65 && nd.hemo.map < 65) log(s, 'MAP has fallen below 65 mmHg.');
  return s;
}

export function apply(prev: SimState, act: string, value?: number): SimState {
  const s: SimState = { ...prev, actions: { ...prev.actions }, log: [...prev.log] };
  const a = s.actions;
  switch (act) {
    case 'antibiotics':
      if (!a.antibiotics) {
        a.antibiotics = true;
        log(s, s.scenario === 'septic' ? 'Broad-spectrum antimicrobials started.' : 'Antimicrobials started (no infection here, so no effect).', 'action');
      }
      break;
    case 'source':
      a.sourceControl = true;
      log(s, s.scenario === 'septic' ? 'Source control achieved.' : 'Nothing to drain in this scenario.', 'action');
      break;
    case 'fluid': {
      const d = derive(prev);
      // fraction of 500 mL still intravascular after about an hour
      const retain = s.scenario === 'septic' ? 0.6 - 0.35 * s.inflammation : s.scenario === 'hemorrhagic' ? 0.35 : 0.65;
      s.volume = clamp(s.volume + 0.1 * retain, 0.3, 1.6);
      s.crystalloidL += 0.5;
      if (s.scenario === 'hemorrhagic') { s.coagDilution += 0.08; s.hb = clamp(s.hb * 0.95, 4, 16); s.plt *= 0.95; }
      log(s, `500 mL balanced crystalloid (total ${s.crystalloidL.toFixed(1)} L).` + (d.hemo.cvp > 14 ? ' CVP was already high: this mostly raises venous pressure.' : ''), 'action');
      break;
    }
    case 'blood':
      s.volume = clamp(s.volume + 0.12, 0.3, 1.6);
      s.hb = clamp(s.hb + 1.2, 4, 16);
      s.coagDilution = Math.max(0, s.coagDilution - 0.15);
      s.plt = clamp(s.plt + 25, 5, 450);
      s.bloodU += 2;
      log(s, 'Balanced blood products (RBC:plasma:platelets).', 'action');
      break;
    case 'ne':
      a.ne = value ?? 0;
      log(s, `Norepinephrine set to ${a.ne.toFixed(2)} µg/kg/min.`, 'action');
      break;
    case 'titrate':
      a.titrate = !a.titrate;
      if (a.titrate && a.ne === 0) a.ne = 0.05;
      log(s, a.titrate ? 'Norepinephrine titrated hourly to MAP 65–70.' : 'Norepinephrine dose fixed.', 'action');
      break;
    case 'inotrope':
      a.inotrope = !a.inotrope;
      log(s, a.inotrope ? 'Inotrope started (dobutamine-like).' : 'Inotrope stopped.', 'action');
      break;
    case 'revasc':
      a.revasc = true;
      log(s, s.scenario === 'cardiogenic' ? 'Culprit artery opened (PCI).' : 'No coronary occlusion in this scenario.', 'action');
      if (s.scenario !== 'cardiogenic') a.revasc = false;
      break;
    case 'control':
      a.hemorrhageControl = true;
      log(s, s.scenario === 'hemorrhagic' ? 'Bleeding controlled (surgery/angioembolization).' : 'No bleeding source here.', 'action');
      break;
    case 'intubate':
      a.intubated = true;
      a.lpv = value === 1;
      log(s, a.lpv ? 'Intubated: VT 6 mL/kg PBW, plateau ≤30, PEEP by FiO2.' : 'Intubated: VT 10 mL/kg, low PEEP.', 'action');
      break;
  }
  return s;
}
