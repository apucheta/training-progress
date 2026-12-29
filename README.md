# My progress

Personal PWA to track training progress for any physical activity: monthly photos, weight chart with a target weight and achieved stages, before/after comparison and training log.
Angular 22 on the front, Supabase (Auth, Postgres, Storage) behind it.

## Try it without an account

```bash
npm install
npm run start:demo
```

Demo data lives in memory and is lost on reload.

## Connect Supabase

1. Create a project at <https://supabase.com>.
2. Open the SQL editor and run every file in `supabase/migrations`, in name order and once each. They create the tables, the private photo bucket and the access policies. When a new version adds a migration, run it before publishing that version.
3. In Authentication, add your user with email and password, then turn off new user sign-ups.
4. Copy the project URL and the **publishable** key into `src/app/config/supabase.config.ts`. That key is meant to be public; the access policies protect the data. Never put the secret key in this project.
5. Run `npm start`.

## Deploy to Cloudflare Pages

The live site is <https://boxing-progress.pages.dev>. Every push to `main` runs `.github/workflows/deploy.yml`, which installs, runs the checks below, builds and publishes. If any step fails, nothing is published and the current version stays online. Pull requests run the same steps without publishing, and a push that only changes Markdown files does not start it.

It needs two repository secrets, in **Settings > Secrets and variables > Actions**:

| Secret                  | Value                                                                       |
| ----------------------- | --------------------------------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | A custom token with only the `Account > Cloudflare Pages > Edit` permission |
| `CLOUDFLARE_ACCOUNT_ID` | The ID of the Cloudflare account that owns the project                      |

Migrations are not automatic: when a version adds a file to `supabase/migrations`, run it in Supabase before pushing to `main`.

To publish by hand, run `npm run build`, open the `boxing-progress` project in Cloudflare Pages, create a new deployment and upload the contents of `dist/boxing-progress/browser`. To go back to an earlier version, use **Rollback** in the project's deployments. Re-running an old `main` run in GitHub publishes that older version again.

On Android, open the site in Chrome and choose **Add to home screen** or **Install app**. The camera and installation need HTTPS, which Pages provides.

### App icon

Each device chooses its icon in **Ajustes**. The choice is kept in the browser and selects which `public/manifest*.webmanifest` is used to install the app, so the icon on the home screen changes after uninstalling and installing again. All the manifests share the same `id`. To add an icon, add its SVG and PNG files to `public/icons`, its manifest, and an entry in `src/app/core/app-icon.ts`.

## Checks

```bash
npm test -- --watch=false
npm run test:db
npm run build
```

`test:db` runs the migrations on an embedded Postgres and verifies that one user can never reach another user's data.

## Structure

- `src/app/domain`: models, rules and repository interfaces
- `src/app/data`: Supabase and demo implementations
- `src/app/features`: one folder per screen

Data needs a connection. Without one, the installed app still opens, but it cannot load or save anything and may ask you to sign in after showing "Conectando…" for a while.
