import { Activity, Heart, Waves, Bug, Wind, Droplets, Droplet, FlaskConical } from 'lucide-react';

export const LESSONS = [
  { slug: 'oxygen', n: 1, title: 'Oxygen delivery', blurb: 'The one equation behind every shock state: content × flow, and what happens when extraction runs out.', icon: Activity, color: '#38bdf8', minutes: 10 },
  { slug: 'heart', n: 2, title: 'The heart as a pump', blurb: 'Pressure-volume loops, Frank–Starling, fluid responsiveness and cardiogenic shock stages.', icon: Heart, color: '#fb7185', minutes: 14 },
  { slug: 'shock', n: 3, title: 'Four kinds of shock', blurb: 'Volume, pump, tone and obstruction. Read the hemodynamic fingerprint and name the shock.', icon: Waves, color: '#f59e0b', minutes: 14 },
  { slug: 'sepsis', n: 4, title: 'Sepsis', blurb: 'From pathogen to organ failure in seven steps; Sepsis-3, Phoenix, SOFA-2 and the 2026 guidelines.', icon: Bug, color: '#a78bfa', minutes: 18 },
  { slug: 'lung', n: 5, title: 'ARDS', blurb: 'Leaky alveoli, baby lungs, and why tidal volume, driving pressure and proning save lives.', icon: Wind, color: '#22d3ee', minutes: 16 },
  { slug: 'kidney', n: 6, title: 'Acute kidney injury', blurb: 'Why creatinine lags, how perfusion pressure and congestion injure the kidney, and how to stage AKI.', icon: Droplets, color: '#fbbf24', minutes: 14 },
  { slug: 'coag', n: 7, title: 'Coagulopathy and DIC', blurb: 'Clot vs bleed phenotypes, ISTH DIC, SIC, and the lab fingerprints that separate DIC from its mimics.', icon: Droplet, color: '#f472b6', minutes: 14 },
  { slug: 'liver', n: 8, title: 'The liver in shock', blurb: 'Hypoxic hepatitis, septic cholestasis, acute liver failure, and reading the time course of liver tests.', icon: FlaskConical, color: '#a3e635', minutes: 12 },
] as const;

export type LessonSlug = (typeof LESSONS)[number]['slug'];
