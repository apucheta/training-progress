# Weight goal and any physical activity
Objective: a target weight with stages and encouragement on every record, and training sessions for any activity. Branch: `feature/weight-goal` (from `main`). Delivery: `ask-on-risk`.
Test runners: `npm test -- --watch=false` (Vitest), `npm run test:db` (RLS policies on embedded Postgres), `npm run build`. Commits need the user's explicit OK on the exact message.

## Specs
- S1: "un peso deseado que se calcule en base al IMC o peso custom". Height gives the healthy range (BMI 18.5 to 24.9) and the suggested target is the nearest edge of that range. Any other target can be typed; outside the range it only warns.
- S2: "siempre, hasta llegar al peso objetivo, se haya decidido por el imc o custom debera decir "estas a tanto de tu peso objetivo"". Example: "estas a x,x kg de tu objetivo". Works for losing and gaining weight. Shown on the weight page and after saving a photo, which also records a weight.
- S3: "que cada registro te aliente". Encouragement compares the last two records; moving away from the target never scolds.
- S4: "si el usuario ya llego al peso objetivo y esta por encima del rango de imc que le proponga un nuevo objetivo".
- S5: "el grafico de comparacion de peso quede como en verde hasta esa etapa como lograda". The weight line is green up to the date of the last achieved stage. A later weight gain does not undo an achieved stage.
- S6: "la idea es tener un rango de peso saludable". The chart shows the range as a band. The range can be replaced by a custom one (accepted plan: muscle gain, medical advice).
- S7: "esta app puede ser extensible a cualquier tipo de actividad fisica". Each session has an activity, suggested or typed; the last one is the default. Stored sessions become "Boxeo". "Clases" becomes "Entrenamientos" and the app is named "Mi progreso"; the web address stays (accepted plan).
- A1 (assumption): the proposed next stage is 5% below the current weight, never below the top of the range.
- A2 (assumption): below the range the proposal is symmetric, upwards.
- A3 (assumption): changing the target starts a new stage; the replaced one is kept but never counts as achieved afterwards.
- Out of scope: waist measurement, per-sport data (distance, sets). Applying the migration to the real project, committing, pushing and publishing need the user's OK.

## Tasks
- T1: Domain: range, stages, status and chart. S1-S6. inline. done
- T2: Schema, RLS and repositories (Supabase and demo). S1, S6, S7. inline. done
- T3: Weight page, goal form, chart and message after a photo. S1-S6. inline. done
- T4: Activities and app name. S7. inline. done
- T5: Independent verification and browser check. inline plus one verifier (Risk item 1). done
- T6: Apply the migration to the real project and publish. S1-S7. inline. done (2026-12-24). Signed-in check pending with the user

## Log
- L1 (2026-12-23): "pienso que esta app puede ser extensible a cualquier tipo de actividad fisica. Tambien me gustaria ponerle como un peso deseado que se calcule en base al IMC o peso custom digamos para que cada registro te aliente y te muestre "estas a x,x kg de tu objetivo""
- L2 (2026-12-23): "la idea es tener un rango de peso saludable"
- L3 (2026-12-23): "siempre, hasta llegar al peso objetivo, se haya decidido por el imc o custom debera decir "estas a tanto de tu peso objetivo" si el usuario ya llego al peso objetivo y esta por encima del rango de imc que le proponga un nuevo objetivo y el grafico de comparacion de peso quede como en verde hasta esa etapa como lograda"
- L4: achieved stages are derived from the weight records, not stored, so correcting a record corrects the stages.
- Risk: item 1 (migration on a database with real data; it only adds two tables and one column with a default).
- L5 (2026-12-23): RED observed for the domain (missing module) and the database tests (missing column) before implementation; page specs were written with the pages. 88 unit tests, 10 database tests and the production build pass. Checked in the browser with demo data at phone and desktop sizes, light and dark.
- L6 (2026-12-23): independent verification: the migration holds (existing rows kept, old app version still inserts, owner-only access). One blocker, fixed: the healthy range was not drawn when every weight was far from it (S6); the scale now always reaches its nearest edge. Also fixed: a goal replaced on a day whose weight was corrected later no longer counts as achieved, double tap on accept, target equal to the current weight once rounded, stale range after a failed save, height and range editable without a new goal, and a select with "Otra" instead of a filtered suggestion list.
- L7 (2026-12-23): after the fixes, 97 unit tests, 10 database tests and the production build pass; range, goal and typed activity checked again in the browser. Not checked: the migration and the new version against the real Supabase project, a real phone.
- L8: known limit: correcting a wrong weight after setting a goal does not change the weight the goal started from; setting the goal again fixes it.
- L9 (2026-12-24): "Sí, publícala". Committed as `29cac16`. The migration ran on the real project from the SQL editor, with the same checksum as the file; the stored rows are identical before and after, RLS is on in the five tables and the visitor role has no access. The new build was uploaded to Cloudflare Pages: 28 files identical to the local build. Native assessment of the commit: medium, review not due. Pending: setting a goal with the real user, on the phone.
