# FORGE

FORGE is a local-first fitness tracking application built with React and Vite. It includes routines, a 90-exercise library, active workout logging, workout history, performance and personal records, body measurements, a training calendar, insights, reusable templates, JSON export, and a deterministic local training-data assistant.

## Local development

```bash
npm ci
npm run dev
```

Build with `npm run build`; preview the local production build with `npm run preview`. Vercel settings are Vite, `npm ci`, `npm run build`, and output directory `dist`. `vercel.json` rewrites application routes to `index.html` for React Router refreshes.

## Validation

Run `npm run lint`, `npm run build`, and the available `npm run validate:*` scripts. `npm run validate:final-features` covers calendar consistency, insights, templates and active-session conflict behavior, backup envelopes, and assistant responses. Existing validators cover exercises, images, routines, workouts, history, performance, progression, records, and body progress.

## Local data and backup

Workout and body data is stored in browser localStorage on this device. Clearing site data may remove it. Different browsers and devices have separate storage; deploying FORGE does not transfer localhost data or synchronize an iPhone and laptop. **Export FORGE data** in Settings downloads a JSON backup; it is not automatic cloud backup. JSON import is not available.

The assistant is deterministic and local. It makes no network calls and is not a general AI, medical, or nutrition service.

## Deployment and asset status

No production deployment URL is available yet. GitHub and Vercel authentication are not configured in this workspace. Once authenticated, use `npx vercel login`, link or create the `forge-fitness` project with `npx vercel`, and deploy with `npx vercel --prod`.

The 42 local exercise WebP files have no verified redistribution licenses. Vite production builds therefore exclude `public/` (`publicDir: false`); exercise records remain available and the existing dumbbell fallback is used. The local photo files remain in the workspace and are excluded from Git by `.gitignore`. The other 48 exercise images are also served by the existing fallback. Review `docs/exercise-image-sources.md` before licensing or adding photos to a public build.

## Known limitations

- Headless Chrome and Edge crashed before rendering, so browser interaction and responsive visual QA remain unverified.
- LocalStorage is browser-specific; cloud sync, authentication, and import are not implemented.
- The workout logger does not distinguish warm-up from working sets and does not support specialized duration/distance metrics.
- The project has not been deployed.
