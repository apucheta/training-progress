# New style: Calendario

Objective: replace the look of the whole app with the "Calendario" direction chosen by the user and show recent training on top of Peso. Branch: `feature/new-style` (from `main` at `0074049`). Delivery: `ask-on-risk`.
Test runners: `npm test -- --watch=false` (Vitest), `npm run test:db` (RLS), `npm run build`. Commits need the user's explicit OK on the exact message; a push to `main` publishes and needs its own OK.

## Specs

- S1: chosen card "Calendario": "Los días que entrenaste, marcados en el calendario. Todo en un solo verde." The sketch is `.impeccable/mocks/decision/calendar.html` (light and dark). It answers "Demasiado color" and "Dibujos de más".
- S2: on opening, "Mi constancia": Peso stays the first section and above everything it shows the training of the last weeks: "14 entrenamientos en 8 semanas", "Los puntos verdes son los días que entrenaste" and the last four weeks with today marked.
- S3: a bad week gets "Darme perspectiva": the text never scolds nor hides the number.
- S4: must keep "Las tres secciones" and "Modo claro y oscuro".
- S5: "Sí, con tildes": every visible text carries its accents. The code stays without them.
- S6: it would feel wrong if "Parece app de gimnasio", "Parece app médica", "Tardo más que ahora". Saving a weight takes the same steps as before.
- Assumptions: with less than eight weeks of history the headline counts the weeks since the first training, so a beginner does not read "2 entrenamientos en 8 semanas"; the achieved stage of the chart keeps its green and the stage in progress turns to the text color; the six icons keep their drawing and change from red to the same green.

## Tasks

- T1 (S2, S3): `recentTraining` in the domain, tests first. Inline. Done.
- T2 (S1, S4): tokens, self-hosted Albert Sans, header, tabs, shared controls, icons and theme color. Inline. Done.
- T3 (S2, S3, S6): training calendar on top of Peso with loading, empty, stale and error states. Inline. Done.
- T4 (S1, S4): weight summary, chart, Fotos, Comparar, Entrenamientos, Ajustes and login. Inline. Done.
- T5 (S5): accents in texts and their tests. Inline. Done.
- T6 (all): suite, build, detector, captures in both modes, finish review, DESIGN.md. Inline. Done.

## Log

- L1 (2026-12-29), the user's request: "despues me gustaria que me haga la entrevista el impeccable para darle otro estilo a la app", then "Sí, empecemos".
- Interview answers: who "Yo y gente cercana"; bad week "Darme perspectiva"; success "No dejé de entrenar"; keep "Las tres secciones", "Modo claro y oscuro"; accents "Sí, con tildes (Recomendado)"; on opening "Mi constancia (Recomendado)"; would feel wrong "Parece app de gimnasio", "Parece app médica", "Tardo más que ahora"; references "Ninguno en particular".
- After two rounds the user asked "Quiero otros tres" and explained: "Demasiado color, Dibujos de más"; closest one: "Ninguno". Third round: three sober styles. Chosen on the decision page: `calendar`.
- Routes: every task inline. The units share the global stylesheet and the texts, so there is no independent parallel work.
- T1 and T3, RED then GREEN: 5 failing tests for `recentTraining`, then 5 for the calendar on Peso. Before the change there were 159 tests; now 169 pass, plus 11 of the database. Production build OK (510.57 kB, 125.64 kB transferred). Detector: no findings.
- Captures in light, dark, 320px and 1280px of every screen (demo data). Fixed from them: the date field overflowed its column, the photo touched the buttons, minor links were out of line, training rows broke badly.
- Contrast: text at least 4.97:1, control borders 3.5:1 (light) and 4.53:1 (dark).
- Finish review, run inline by the same agent because the named reviewer does not exist here. Disposition: ship. Adaptation against the sketch: the header keeps the icon each person chooses. DESIGN.md and `.impeccable/design.json` written from the build.
- Not checked: Android phone, real account, screen reader, the camera with its live image.
- Risk: none. No stored data, permission or contract changes.
