# Boxing progress
Objective: personal PWA (web and Android) to record boxing progress. Branch: `feature/boxing-progress`. Delivery: `ask-on-risk`.
Test runners: `npm test -- --watch=false` (Vitest), `npm run test:db` (RLS policies on embedded Postgres), `npm run build`.

## Specs
- S1: "subir una foto inicial y mes a mes ir subiendo nuevas fotos". Check-in with photo, weight and short note. The camera shows the previous photo semi-transparent.
- S2: "agregar el peso y que me vaya haciendo una grafica". Weight can be recorded any day, one value per day.
- S3: "Me gustaria que la app sea tanto web como para android por ahora". Installable PWA from one codebase.
- S4: "dale, vamos con ese plan. Angular y supabase". Supabase Auth, Postgres and private Storage, with RLS so each user only reaches their own data.
- S5: Before and after: choose two dates and compare them with a slider (accepted plan).
- S6: Training log: date, duration and how it felt (accepted plan).
- S7: Data access behind own interfaces such as `WeightRepository` so the backend can be replaced (accepted plan).
- A1 (assumption): no sign-up screen; the single user is created in the Supabase dashboard.
- A2 (assumption): a demo mode with in-memory data allows trying the app without a Supabase project.
- S8: "pasemos a español los textos". All app copy, dates, decimals and backend errors in Spanish, worded without accents in code per the user's standing rule.

## Tasks
- T1: Angular 22 PWA scaffold. S3. inline. done, uncommitted
- T2: Schema, private bucket and RLS policies with tests. S4. inline. done, uncommitted
- T3: Domain, repositories (Supabase and demo) and login. S4, S7. inline. done, uncommitted
- T4: Weight page with chart. S2. inline. done, uncommitted
- T5: Check-ins with camera overlay, and comparison. S1, S5. inline. done, uncommitted
- T6: Training log. S6. inline. done, uncommitted
- T7: README with setup and deploy steps, browser check. S3, S4. inline. done, uncommitted
- T8: Create the Supabase project and deploy. S3, S4. inline. done, uncommitted. Android phone check pending with the user
- T9: Spanish copy. S8. inline. done, uncommitted

## Log
- L1 (2026-12-21): "claudito, en enero voy a empezar a hacer boxeo y me gustaria generarme una app medio para mi donde grabar mi progreso. Inicialmente voy a hacer boxeo recreativo y me gustaria por ejemplo, subir una foto inicial y mes a mes ir subiendo nuevas fotos, tambien agregar el peso y que me vaya haciendo una grafica. Que podriamos hacer? Me gustaria que la app sea tanto web como para android por ahora"
- L2 (2026-12-21): "dale, vamos con ese plan. Angular y supabase"
- L3: Docker is not available, so RLS is tested on PGlite with stubbed `auth` and `storage` schemas.
- L4 (2026-12-21): RED observed for domain and data specs before implementation. Page specs were written after the pages. Results: 39 unit tests, 6 RLS tests and the production build pass. Loosening one policy in a scratch copy made the RLS suite fail as expected.
- L5 (2026-12-21): checked in Chrome with a simulated camera: overlay, capture, file picker, save, chart, sign out. Production build registers its service worker and reports no installability errors. Not checked: a real Supabase project, a real Android phone.
- L6 (2026-12-21): UI copy is in English, following the user's standing rule for generated artifacts.
- Risk: item 2 (new auth and RLS policies protecting personal photos).
- L7 (2026-12-21): independent verification found no security blocker and one S2 blocker: a page left open overnight replaced the previous day's weight. Fixed in `shared/follow-today.ts`; the verifier's own probe now keeps both days. Also fixed: photo deleted when the insert response was lost, expired photo links on resume, changes saved during the first load not showing, error on offline sign-out, blank screen while connecting.
- L8 (2026-12-21): after the fixes, 47 unit tests, 6 RLS tests, the production build and the Chrome flow pass. Known limits: lists read at most 1000 rows; if the connection drops exactly while saving a check-in, retrying can create a visible duplicate.
- L9 (2026-12-21): "me gusta, pasemos a español los textos". Supersedes L6.
- L10 (2026-12-22): Supabase project `boxing-progress` (free plan, Sao Paulo) created and the migration applied; the editor content matched the file checksum. Read back from the database: RLS on in the three tables, no anon grants, private bucket. Sign-ups are off. With only the publishable key the three tables answer "permission denied" and the photo list is empty.
- L11 (2026-12-22): published to Cloudflare Pages by direct upload at https://boxing-progress.pages.dev. Every served file matches the local build, app routes open, and a clean Chrome profile activates the service worker with no installability errors. Pending: sign in with the real user, save weight, photo and training, clean up the test data, and check on a real Android phone.
- L12 (2026-12-22): signed in as the real user on the published site: two weights with chart, two photos, comparison and one training session saved and still there after a reload. The database holds exactly those rows, each check-in points to an existing private JPEG (3200 px test image stored at about 25 kB), and there is one user. Saving a photo without weight is refused with "Falta el peso". Pending: delete this test data and check on a real Android phone.
- L13 (2026-12-22): the user approved deleting the test data. Deleted from the app; the database and the bucket are empty and one user remains. 50 unit tests and 6 RLS tests pass.
