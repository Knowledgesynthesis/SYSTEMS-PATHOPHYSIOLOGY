# Systems Pathophysiology

Interactive, evidence-based teaching on how organ failure spreads in critical illness: shock, sepsis, ARDS, acute kidney injury, coagulopathy and the liver.

**Live site:** https://systems-pathophysiology.vercel.app

## What is inside

| Part | What you do |
| --- | --- |
| 8 lessons | Oxygen delivery, the heart as a pump, four kinds of shock, sepsis, ARDS, AKI, coagulopathy and DIC, the liver in shock. Each has animated mechanism explorers, sliders that drive a physiology model, pattern games and short checks. |
| Cascade lab | Treat septic, cardiogenic or hemorrhagic shock hour by hour and watch the organ network, SOFA-2 and trends respond. |
| Bedside cases | Four branching cases (pediatric septic shock, pneumonia with ARDS and AKI, STEMI cardiogenic shock, trauma hemorrhage) with a live monitor. |
| Question bank | 39 questions with reasoning and sources; mastery tracked per topic in the browser. |
| Scores | SOFA-2, Phoenix, ISTH overt DIC, SIC, KDIGO, OI/OSI, FENa/FEUrea, predicted body weight, each showing why every point was given. |
| Sources | Every guideline and trial cited, with DOI and PubMed links. |

Content is current to the Surviving Sepsis Campaign 2026 adult and pediatric guidelines, SOFA-2 (2025), Phoenix criteria (2024), the Global ARDS definition (2023/24), ATS ARDS guideline (2024), PALICC-2 (2023), KDIGO 2012 (with notes on the 2026 public-review draft), and ISTH DIC/SIC guidance.

The simulators are teaching models. Their coefficients are tuned to reproduce typical patterns, not to predict individual patients, and are labeled as such where they appear.

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check and production build
```

Stack: React 18, TypeScript (strict), Vite 5, Tailwind CSS, React Router, Zustand (progress saved in localStorage), vite-plugin-pwa.

The service worker activates new deploys immediately and reloads open tabs (`public/sw-reload.js`), and `vercel.json` keeps `sw.js` and `index.html` uncached, so returning visitors always get the latest version.

### Layout

```
src/
  lib/        physiology models (circulation, PV loop, creatinine, cascade), scores, progress store
  data/       lessons, questions, cases, sources
  lessons/    one file per lesson
  pages/      home, lesson shell, cascade lab, cases, quiz, tools, sources
  components/ shared UI, calculators, charts
```
