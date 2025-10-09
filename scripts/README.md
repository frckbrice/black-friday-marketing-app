# 📜 Build Scripts

This directory contains build automation scripts for the Marketing app.

## 🔄 Service Worker Sync Script

### `sync-service-worker.js`

**Purpose**: Automatically syncs the Firebase messaging service worker to locale directories.

**Why**: Due to i18n routing (`/app/[locale]/`), Firebase service workers need to be available at both root and locale-specific paths to avoid redirect issues.

**What it does**:

- Copies `public/firebase-messaging-sw.js` to:
  - `public/en/firebase-messaging-sw.js`
  - `public/fr/firebase-messaging-sw.js`
- Ensures files are identical for consistent FCM functionality
- Creates directories if they don't exist
- Provides detailed logging and error handling

**Usage**:

```bash
# Manual sync (if needed)
yarn sync-sw

# Automatic sync (runs before every build)
yarn build
```

**Integration**:

- Automatically runs before every `yarn build`
- Integrated into CI/CD pipeline
- Part of quality checks process

**Benefits**:

- ✅ Eliminates manual copying
- ✅ Prevents out-of-sync files
- ✅ Production-ready automation
- ✅ Maintains working FCM solution
- ✅ Zero maintenance overhead

**Files Managed**:

- Source: `public/firebase-messaging-sw.js`
- Targets: `public/{en,fr}/firebase-messaging-sw.js`

---

## 🤖 How it Works in CI/CD

```bash
# Development
yarn dev           # No sync needed (development only)

# Production Build
yarn build         # Runs sync-sw → next build
yarn start         # Serves optimized build

# Quality Checks
yarn quality-check # Includes build (so includes sync)
```

## 🔧 Adding New Locales

To add a new locale (e.g., `es`):

1. Update `scripts/sync-service-worker.js`:

```javascript
const targets = [
  // ... existing targets
  path.join(__dirname, '../public/es/firebase-messaging-sw.js'),
];
```

2. Update Next.js headers in `next.config.js`:

```javascript
{
  source: '/es/firebase-messaging-sw.js',
  headers: [
    { key: 'Service-Worker-Allowed', value: '/' }
  ]
}
```

The sync script will handle the rest automatically!
