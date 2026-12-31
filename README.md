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

This workspace is linked locally to the Vercel project `forge`, but a production URL has not been verified from this environment. Use `npx vercel login` and `npx vercel --prod` after Vercel CLI authentication is available.

The production build includes 42 processed exercise WebP images using their existing exercise IDs and paths. Their source URLs and redistribution licenses are not recorded, so licensing remains unverified; the owner requested restoration for personal use. The other 48 exercises use the existing fallback. Source JPEGs remain local and ignored by Git. Review `docs/exercise-image-sources.md` for asset provenance and processing details. An unprotected Vercel deployment is publicly accessible, not private.

## Known limitations

- Headless Chrome and Edge crashed before rendering, so browser interaction and responsive visual QA remain unverified.
- LocalStorage is browser-specific; cloud sync, authentication, and import are not implemented.
- The workout logger does not distinguish warm-up from working sets and does not support specialized duration/distance metrics.
- Deployment and live image delivery have not been verified from this workspace.
