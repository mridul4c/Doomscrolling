# QuitScroll

Habit app that helps people cut mindless phone scrolling. Android first (Expo + React Native), iOS later. Publisher: Uppercrust Tradecom LLP. Plan, decisions and risks: [PLAN.md](PLAN.md).

## Commands

```bash
npm install
npm run check        # typecheck + lint + prettier + tests (run before every commit)
npm test             # Jest
npm run test:tz      # date/streak tests in four time zones (Node reads TZ at start-up)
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

## Local Android builds

`modules/usage-stats` is native (Kotlin). EAS builds need nothing extra. To compile locally, install JDK 17+ and the Android SDK, set `ANDROID_HOME`, run `npx expo prebuild --platform android`, then `cd android && ./gradlew :app:assembleDebug`. The Kotlin unit tests run with `./gradlew :usage-stats:testDebugUnitTest` (no emulator needed). The app falls back to manual check-ins where the module is missing (iOS, web).

## Releasing

Try the whole app on a phone without any accounts: build the `qa` profile (simulated store, developer tools): `docs/setup/release.md` §3a.

Step-by-step (Expo login, keys, signing, Play upload, rollout): `docs/setup/release.md`. Checklist: `RELEASE_CHECKLIST.md`. After a `preview` build, check the APK with `node scripts/check-release-apk.mjs app.apk --version <version>` (needs the Android SDK; Node 22.18+).

## Legal pages

The privacy policy and terms are written in `legal/*.md` (publisher details in `legal/vars.json`). After editing, run `npm run build:legal` (Node 22.18 or newer): it rewrites the in-app text and the hosted pages in `site/`. See `docs/setup/legal-and-store.md` for review, hosting and Play Console steps, and `store/` for the listing and Data safety drafts.

## Purchases

The paywall is custom and driven by RevenueCat offerings. Which store backs a build depends on the keys it was built with:

| Build | Key | Store |
|-------|-----|-------|
| Development, `REVENUECAT_TEST_STORE_KEY` set | Test Store key | RevenueCat Test Store (simulated purchases) |
| Any, `REVENUECAT_ANDROID_API_KEY` set | Google Play public key | Real Google Play billing |
| Development, no key | none | In-memory fake store with sample plans, so the UI works anywhere |
| Release, no key | none | Never unlocks (shows "can't check your subscription") |

Full setup (Play products, RevenueCat, test checklist): [docs/setup/play-and-revenuecat.md](docs/setup/play-and-revenuecat.md).
