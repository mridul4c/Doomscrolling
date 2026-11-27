# QuitScroll

Habit app that helps people cut mindless phone scrolling. Android first (Expo + React Native), iOS later. Publisher: Uppercrust Tradecom LLP. Plan, decisions and risks: [PLAN.md](PLAN.md).

## Commands

```bash
npm install
npm run check        # typecheck + lint + prettier + tests (run before every commit)
npm test             # Jest
npm start            # Metro for the dev client (needs a development build installed)
```

## Layout

```
src/app/       Expo Router routes (wiring only)
src/core/      Reusable template: theme, analytics, onboarding engine, entitlement, config
src/product/   QuitScroll-specific config and features
```

`core/` must not import `product/` or `app/` (enforced by ESLint).

## First Android dev build (EAS)

1. `npx eas-cli@latest login` (Expo account).
2. `npx eas-cli@latest init`, then paste the printed project ID into `EAS_PROJECT_ID` in `app.config.ts`.
3. Firebase: create a project, add an Android app with package `com.uppercrustlabs.quitscroll`, download `google-services.json`.
   - Local builds: put it in the repo root (git-ignored).
   - EAS: create a **file** environment variable named `GOOGLE_SERVICES_JSON` with its contents (Expo dashboard → project → Environment variables).
   - Without the file the app still builds; analytics falls back to console logging in dev.
4. `npx eas-cli@latest build --profile development --platform android`, install the APK on a device, then `npm start`.

In `__DEV__` builds the paywall and Today placeholders show a dev-only unlock/lock button to exercise navigation. Release builds cannot unlock (M4 replaces the stub with RevenueCat).
