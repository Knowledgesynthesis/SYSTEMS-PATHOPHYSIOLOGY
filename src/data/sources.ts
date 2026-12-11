export type Source = {
  id: string;
  short: string;
  cite: string;
  doi?: string;
  url?: string;
  pmid?: string;
  note?: string;
  topic: 'Sepsis' | 'Shock & heart' | 'Lung' | 'Kidney' | 'Coagulation' | 'Liver' | 'Scores';
};

export const SOURCES: Source[] = [
  // Sepsis
  { id: 'sepsis3', topic: 'Sepsis', short: 'Sepsis-3 (2016)', cite: 'Singer M, et al. The Third International Consensus Definitions for Sepsis and Septic Shock (Sepsis-3). JAMA. 2016;315(8):801-10.', doi: '10.1001/jama.2016.0287', pmid: '26903338' },
  { id: 'ssc2026', topic: 'Sepsis', short: 'SSC adult guidelines 2026', cite: 'Prescott HC, et al. Surviving Sepsis Campaign: international guidelines for management of sepsis and septic shock 2026. Intensive Care Med. 2026;52(5):863-936.', doi: '10.1007/s00134-026-08361-1', pmid: '41870560' },
  { id: 'ssc2026exec', topic: 'Sepsis', short: 'SSC adult 2026, executive summary', cite: 'Prescott HC, et al. Executive Summary: Surviving Sepsis Campaign international guidelines 2026. Crit Care Med. 2026;54(4):715-724.', doi: '10.1097/CCM.0000000000007089', pmid: '41869831' },
  { id: 'ssc2026peds', topic: 'Sepsis', short: 'SSC pediatric guidelines 2026', cite: 'Weiss SL, et al. Surviving Sepsis Campaign International Guidelines for the Management of Sepsis and Septic Shock in Children 2026. Pediatr Crit Care Med. 2026;27(4):379-434.', doi: '10.1097/PCC.0000000000003927', pmid: '41869844' },
  { id: 'ssc2026practice', topic: 'Sepsis', short: 'Using SSC 2026 in practice', cite: 'Azevedo LCP, et al. Using the 2026 Surviving Sepsis Campaign Guidelines in Practice. Crit Care Sci. 2026;38:e20260036.', doi: '10.62675/2965-2774.20260036', pmid: '42138866' },
  { id: 'ssc2021', topic: 'Sepsis', short: 'SSC adult guidelines 2021', cite: 'Evans L, et al. Surviving Sepsis Campaign: International Guidelines for Management of Sepsis and Septic Shock 2021. Crit Care Med. 2021;49(11):e1063-e1143.', doi: '10.1097/CCM.0000000000005337', pmid: '34605781', note: 'Source used here for corticosteroid and vasopressin thresholds.' },
  { id: 'ssc2020peds', topic: 'Sepsis', short: 'SSC pediatric guidelines 2020', cite: 'Weiss SL, et al. Surviving Sepsis Campaign International Guidelines for the Management of Septic Shock and Sepsis-Associated Organ Dysfunction in Children. Pediatr Crit Care Med. 2020;21(2):e52-e106.', doi: '10.1097/PCC.0000000000002198', pmid: '32032273' },
  { id: 'phoenix', topic: 'Scores', short: 'Phoenix criteria (2024)', cite: 'Schlapbach LJ, et al. International Consensus Criteria for Pediatric Sepsis and Septic Shock. JAMA. 2024;331(8):665-674.', doi: '10.1001/jama.2024.0179', pmid: '38245889' },
  { id: 'sofa2', topic: 'Scores', short: 'SOFA-2 (2025)', cite: 'Ranzani OT, et al. Development and Validation of the Sequential Organ Failure Assessment (SOFA)-2 Score. JAMA. 2025;334(23):2090-2103.', doi: '10.1001/jama.2025.20516', pmid: '41159833' },
  { id: 'sofa2method', topic: 'Scores', short: 'SOFA-2 rationale', cite: 'Moreno R, et al. Rationale and Methodological Approach Underlying the Development of the SOFA-2 Score. JAMA Netw Open. 2025;8(10):e2545040.', doi: '10.1001/jamanetworkopen.2025.45040', pmid: '41159829' },
  { id: 'clovers', topic: 'Sepsis', short: 'CLOVERS (2023)', cite: 'NHLBI PETAL Network. Early Restrictive or Liberal Fluid Management for Sepsis-Induced Hypotension. N Engl J Med. 2023;388(6):499-510.', doi: '10.1056/NEJMoa2212663', pmid: '36688507' },
  { id: 'classic', topic: 'Sepsis', short: 'CLASSIC (2022)', cite: 'Meyhoff TS, et al. Restriction of Intravenous Fluid in ICU Patients with Septic Shock. N Engl J Med. 2022;386(26):2459-2470.', doi: '10.1056/NEJMoa2202707', pmid: '35709019' },
  { id: 'andromeda', topic: 'Sepsis', short: 'ANDROMEDA-SHOCK (2019)', cite: 'Hernández G, et al. Effect of a Resuscitation Strategy Targeting Peripheral Perfusion Status vs Serum Lactate Levels on 28-Day Mortality. JAMA. 2019;321(7):654-664.', doi: '10.1001/jama.2019.0071', pmid: '30772908' },
  { id: 'adrenal', topic: 'Sepsis', short: 'ADRENAL (2018)', cite: 'Venkatesh B, et al. Adjunctive Glucocorticoid Therapy in Patients with Septic Shock. N Engl J Med. 2018;378(9):797-808.', doi: '10.1056/NEJMoa1705835', pmid: '29347874' },
  { id: 'vasst', topic: 'Sepsis', short: 'VASST (2008)', cite: 'Russell JA, et al. Vasopressin versus norepinephrine infusion in patients with septic shock. N Engl J Med. 2008;358(9):877-87.', doi: '10.1056/NEJMoa067373', pmid: '18305265' },
  { id: 'sepsispam', topic: 'Sepsis', short: 'SEPSISPAM (2014)', cite: 'Asfar P, et al. High versus low blood-pressure target in patients with septic shock. N Engl J Med. 2014;370(17):1583-93.', doi: '10.1056/NEJMoa1312173', pmid: '24635770' },
  { id: 'lactatepitfalls', topic: 'Sepsis', short: 'Pitfalls of lactate clearance', cite: 'Hernández G, Bellomo R, Bakker J. The ten pitfalls of lactate clearance in sepsis. Intensive Care Med. 2019;45(1):82-85.', doi: '10.1007/s00134-018-5213-x', pmid: '29754310' },
  { id: 'endothelium', topic: 'Sepsis', short: 'Endothelial responses in sepsis', cite: 'Joffre J, et al. Endothelial Responses in Sepsis. Am J Respir Crit Care Med. 2020;202(3):361-370.', doi: '10.1164/rccm.201910-1911TR', pmid: '32101446' },
  // Shock & heart
  { id: 'vincent', topic: 'Shock & heart', short: 'Circulatory shock review', cite: 'Vincent JL, De Backer D. Circulatory shock. N Engl J Med. 2013;369(18):1726-34.', doi: '10.1056/NEJMra1208943', pmid: '24171518' },
  { id: 'scai', topic: 'Shock & heart', short: 'SCAI SHOCK stages (2022)', cite: 'Naidu SS, et al. SCAI SHOCK Stage Classification Expert Consensus Update. J Am Coll Cardiol. 2022;79(9):933-946.', doi: '10.1016/j.jacc.2022.01.018', pmid: '35115207' },
  { id: 'danger', topic: 'Shock & heart', short: 'DanGer Shock (2024)', cite: 'Møller JE, et al. Microaxial Flow Pump or Standard Care in Infarct-Related Cardiogenic Shock. N Engl J Med. 2024;390(15):1382-1393.', doi: '10.1056/NEJMoa2312572', pmid: '38587239' },
  { id: 'iabp', topic: 'Shock & heart', short: 'IABP-SHOCK II (2012)', cite: 'Thiele H, et al. Intraaortic balloon support for myocardial infarction with cardiogenic shock. N Engl J Med. 2012;367(14):1287-96.', pmid: '22920912' },
  { id: 'eclsshock', topic: 'Shock & heart', short: 'ECLS-SHOCK (2023)', cite: 'Thiele H, et al. Extracorporeal Life Support in Infarct-Related Cardiogenic Shock. N Engl J Med. 2023;389(14):1286-1297.', doi: '10.1056/NEJMoa2307227', pmid: '37634145' },
  { id: 'cardiorenal', topic: 'Shock & heart', short: 'Cardiorenal syndrome', cite: 'Ronco C, et al. Cardiorenal syndrome. J Am Coll Cardiol. 2008;52(19):1527-39.', doi: '10.1016/j.jacc.2008.07.051', pmid: '19007588' },
  { id: 'mullens', topic: 'Shock & heart', short: 'Venous congestion and renal function', cite: 'Mullens W, et al. Importance of venous congestion for worsening of renal function in advanced decompensated heart failure. J Am Coll Cardiol. 2009;53(7):589-596.', doi: '10.1016/j.jacc.2008.05.068', pmid: '19215833' },
  { id: 'proppr', topic: 'Shock & heart', short: 'PROPPR (2015)', cite: 'Holcomb JB, et al. Transfusion of plasma, platelets, and red blood cells in a 1:1:1 vs a 1:1:2 ratio and mortality in patients with severe trauma. JAMA. 2015;313(5):471-82.', doi: '10.1001/jama.2015.12', pmid: '25647203' },
  { id: 'crash2', topic: 'Shock & heart', short: 'CRASH-2 (2010)', cite: 'CRASH-2 trial collaborators. Effects of tranexamic acid on death, vascular occlusive events, and blood transfusion in trauma patients with significant haemorrhage. Lancet. 2010;376(9734):23-32.', doi: '10.1016/S0140-6736(10)60835-5', pmid: '20554319' },
  // Lung
  { id: 'berlin', topic: 'Lung', short: 'Berlin ARDS definition (2012)', cite: 'ARDS Definition Task Force. Acute respiratory distress syndrome: the Berlin Definition. JAMA. 2012;307(23):2526-33.', doi: '10.1001/jama.2012.5669', pmid: '22797452' },
  { id: 'globalards', topic: 'Lung', short: 'Global ARDS definition (2023)', cite: 'Matthay MA, et al. A New Global Definition of Acute Respiratory Distress Syndrome. Am J Respir Crit Care Med. 2024;209(1):37-47.', doi: '10.1164/rccm.202303-0558WS', pmid: '37487152' },
  { id: 'ats2024', topic: 'Lung', short: 'ATS ARDS guideline update (2024)', cite: 'Qadir N, et al. An Update on Management of Adult Patients with ARDS: An Official ATS Clinical Practice Guideline. Am J Respir Crit Care Med. 2024;209(1):24-36.', doi: '10.1164/rccm.202311-2011ST', pmid: '38032683' },
  { id: 'palicc2', topic: 'Lung', short: 'PALICC-2 (2023)', cite: 'Emeriaud G, et al. Executive Summary of the Second International Guidelines for the Diagnosis and Management of Pediatric ARDS (PALICC-2). Pediatr Crit Care Med. 2023;24(2):143-168.', doi: '10.1097/PCC.0000000000003147', pmid: '36661420' },
  { id: 'arma', topic: 'Lung', short: 'ARDSNet ARMA (2000)', cite: 'ARDS Network. Ventilation with lower tidal volumes as compared with traditional tidal volumes for acute lung injury and ARDS. N Engl J Med. 2000;342(18):1301-8.', doi: '10.1056/NEJM200005043421801', pmid: '10793162' },
  { id: 'proseva', topic: 'Lung', short: 'PROSEVA (2013)', cite: 'Guérin C, et al. Prone positioning in severe acute respiratory distress syndrome. N Engl J Med. 2013;368(23):2159-68.', doi: '10.1056/NEJMoa1214103', pmid: '23688302' },
  { id: 'amato', topic: 'Lung', short: 'Driving pressure (2015)', cite: 'Amato MBP, et al. Driving pressure and survival in the acute respiratory distress syndrome. N Engl J Med. 2015;372(8):747-55.', doi: '10.1056/NEJMsa1410639', pmid: '25693014' },
  // Kidney
  { id: 'kdigo2012', topic: 'Kidney', short: 'KDIGO AKI guideline (2012)', cite: 'Kidney Disease: Improving Global Outcomes (KDIGO) Acute Kidney Injury Work Group. KDIGO Clinical Practice Guideline for Acute Kidney Injury. Kidney Int Suppl. 2012;2:1-138.', url: 'https://kdigo.org/guidelines/acute-kidney-injury/' },
  { id: 'kdigo2026', topic: 'Kidney', short: 'KDIGO AKI/AKD 2026 public-review draft', cite: 'KDIGO 2026 Clinical Practice Guideline for Acute Kidney Injury and Acute Kidney Disease. Public review draft, March 2026 (final version not yet published).', url: 'https://kdigo.org/guidelines/acute-kidney-injury/' },
  { id: 'saaki', topic: 'Kidney', short: 'SA-AKI, ADQI 28 (2023)', cite: 'Zarbock A, et al. Sepsis-associated acute kidney injury: consensus report of the 28th ADQI workgroup. Nat Rev Nephrol. 2023;19(6):401-417.', doi: '10.1038/s41581-023-00683-3', pmid: '36823168' },
  { id: 'starrt', topic: 'Kidney', short: 'STARRT-AKI (2020)', cite: 'STARRT-AKI Investigators. Timing of Initiation of Renal-Replacement Therapy in Acute Kidney Injury. N Engl J Med. 2020;383(3):240-251.', doi: '10.1056/NEJMoa2000741', pmid: '32668114' },
  { id: 'kgfr', topic: 'Kidney', short: 'Kinetic GFR (2013)', cite: 'Chen S. Retooling the creatinine clearance equation to estimate kinetic GFR when the plasma creatinine is changing acutely. J Am Soc Nephrol. 2013;24(6):877-88.', doi: '10.1681/ASN.2012070653', pmid: '23704286' },
  { id: 'hrsaki', topic: 'Kidney', short: 'AKI in cirrhosis, ADQI/ICA (2024)', cite: 'Nadim MK, et al. Acute kidney injury in patients with cirrhosis: ADQI and International Club of Ascites joint multidisciplinary consensus meeting. J Hepatol. 2024;81(1):163-183.', doi: '10.1016/j.jhep.2024.03.031', pmid: '38527522' },
  // Coag
  { id: 'isthdic', topic: 'Coagulation', short: 'ISTH overt DIC score (2001)', cite: 'Taylor FB Jr, et al. Towards definition, clinical and laboratory criteria, and a scoring system for disseminated intravascular coagulation. Thromb Haemost. 2001;86(5):1327-30.', pmid: '11816725' },
  { id: 'sic2017', topic: 'Coagulation', short: 'SIC criteria (2017)', cite: 'Iba T, et al. New criteria for sepsis-induced coagulopathy (SIC) following the revised sepsis definition. BMJ Open. 2017;7(9):e017046.', doi: '10.1136/bmjopen-2017-017046', pmid: '28963294' },
  { id: 'sic2019', topic: 'Coagulation', short: 'ISTH guidance on SIC and DIC (2019)', cite: 'Iba T, et al. Diagnosis and management of sepsis-induced coagulopathy and disseminated intravascular coagulation. J Thromb Haemost. 2019;17(11):1989-1994.', doi: '10.1111/jth.14578', pmid: '31410983' },
  { id: 'dicdiff', topic: 'Coagulation', short: 'Differential diagnosis of sepsis DIC (2019)', cite: 'Iba T, et al. Differential diagnoses for sepsis-induced DIC: communication from the SSC on DIC of the ISTH. J Thromb Haemost. 2019;17(2):415-419.', doi: '10.1111/jth.14354', pmid: '30618150' },
  // Liver
  { id: 'hh', topic: 'Liver', short: 'Hypoxic hepatitis review', cite: 'Henrion J. Hypoxic hepatitis. Liver Int. 2012;32(7):1039-52.', doi: '10.1111/j.1478-3231.2011.02655.x', pmid: '22098491' },
  { id: 'alf', topic: 'Liver', short: 'Acute liver failure review', cite: 'Stravitz RT, Lee WM. Acute liver failure. Lancet. 2019;394(10201):869-881.', doi: '10.1016/S0140-6736(19)31894-X', pmid: '31498101' },
  { id: 'palf', topic: 'Liver', short: 'Pediatric ALF Study Group (2006)', cite: 'Squires RH Jr, et al. Acute liver failure in children: the first 348 patients in the PALF study group. J Pediatr. 2006;148(5):652-658.', doi: '10.1016/j.jpeds.2005.12.051', pmid: '16737880' },
];

export const SRC: Record<string, Source> = Object.fromEntries(SOURCES.map((s) => [s.id, s]));

export function sourceLink(s: Source): string {
  if (s.doi) return `https://doi.org/${s.doi}`;
  if (s.url) return s.url;
  if (s.pmid) return `https://pubmed.ncbi.nlm.nih.gov/${s.pmid}/`;
  return '#';
}
