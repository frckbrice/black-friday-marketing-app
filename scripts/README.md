# Build Scripts

This directory contains build automation and utility scripts for the lottery app.

## Scripts Overview

| File | Purpose |
|------|---------|
| `sync-service-worker.js` | Syncs Firebase messaging service worker to locale directories (`public/en`, `public/fr`). Runs before `yarn build`. |
| `copy-firebase-sw.js` | Alternative script that copies `public/firebase-messaging-sw.js` to locale paths. |
| `fix-console-statements.js` | Replaces `console.*` with `apiLogger.*` in `src/` (skips test and script files). |
| `generate-pwa-icons.js` | Generates PWA SVG icons for locales (en, fr). |
| `create-storage-bucket.sh` | Creates and configures a Firebase Storage bucket via Firebase/Google Cloud CLI. |
| `vercel-status.sh` | Shows recent Vercel deployments, project info, and build status. Requires `vercel` CLI and optional `VERCEL_ORG_ID` / `VERCEL_TOKEN`. |
| `init-database.sql` | SQL schema and seed data for the application (users, categories, products, games, tickets, etc.). |
| `test-health-endpoint.js` | Tests the app health endpoint. Usage: `node scripts/test-health-endpoint.js [--quick \| --detailed \| --format]`. |
| `test-notification-setup.js` | Verifies notification system setup (Firebase config, service worker, routes, components). |
| `test-notifications.js` | Tests notification sending. |
| `test-order-workflow.js` | Browser-console order workflow tests (auth, validation, queries). |
| `test-payment-workflow.js` | Browser-console payment workflow tests (auth headers, cache, offline, endpoints). |
| `test-twilio.js` | Sends a test SMS via Twilio. Usage: `node scripts/test-twilio.js +237XXXXXXXXX`. |

## Service Worker Sync (sync-service-worker.js)

**Purpose**: Ensures the Firebase messaging service worker is available at root and locale paths for i18n routing (`/app/[locale]/`).

**What it does**:
- Copies `public/firebase-messaging-sw.js` to `public/en/firebase-messaging-sw.js` and `public/fr/firebase-messaging-sw.js`
- Creates directories if missing
- Exits with code 1 if not all targets are synced

**Usage**:
```bash
yarn sync-sw    # manual sync
yarn build      # runs sync before build
```

## Adding New Locales

To add a new locale (e.g. `es`):

1. In `scripts/sync-service-worker.js`, add to `targets`:
   `path.join(__dirname, '../public/es/firebase-messaging-sw.js')`
2. In `next.config.js`, add the corresponding Service-Worker-Allowed header for `/es/firebase-messaging-sw.js`.

## CI/CD

- `yarn dev` – no sync (dev only)
- `yarn build` – runs sync-sw then next build
- `yarn quality-check` – includes build, so includes sync
