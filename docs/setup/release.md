# Release: build, sign and upload to Google Play (M10)

Menu names in the Expo dashboard, Google Cloud and Play Console change from time to time. If a label here does not match, the linked docs are the source of truth. Run the commands from the repository root. Use `npx eas-cli@latest` instead of a bare `eas`.

## What is ready, and what only you can do

Ready in the repository: the build profiles (`eas.json`), version handling, a guard that stops a production build with a missing key, the release-check script, release notes, the checklists. **Only you can:** log in to Expo, create the EAS project, add the secrets, let EAS create the signing key, create the Play app, and press the upload buttons. I cannot sign, build in the cloud or reach Play from here.

## 1. Expo account and project (free)

The free Expo plan is enough to launch: 15 Android builds a month, a low-priority queue (waits of 90 minutes or more at busy times), a 45-minute build limit, and Expo Submit is included. A paid plan only buys faster queues; you do not need one. (Figures from expo.dev/pricing when I checked; they can change.)

1. `npx eas-cli@latest login` (create an account at expo.dev first).
2. `npx eas-cli@latest init`. It prints a project ID. Paste it into `EAS_PROJECT_ID` at the top of `app.config.ts` and commit.
3. If you want the project under your company, create an Expo organisation first and run `init` as a member of it.

## 2. Production environment variables

The production build needs two things. Without them the build **stops with a clear message** (that is deliberate: an app without the store key can never unlock, and one without the Firebase file has no crash reporting).

| Name | What | How |
|---|---|---|
| `REVENUECAT_ANDROID_API_KEY` | RevenueCat's Google Play public key (starts `goog_`) | `npx eas-cli@latest env:set --name REVENUECAT_ANDROID_API_KEY --value goog_xxx --environment production --visibility sensitive` |
| `GOOGLE_SERVICES_JSON` | The file `google-services.json` from your Firebase project (Android app `com.uppercrustlabs.quitscroll`) | `npx eas-cli@latest env:set --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --environment production` |

Add the same two to the `preview` environment so the test APK behaves like production. **Never** add `REVENUECAT_TEST_STORE_KEY` to `preview` or `production`: RevenueCat deliberately crashes release builds that carry it, and the app ignores it outside development builds anyway. You can also add variables on expo.dev → your project → Environment variables.

Quick check without spending a build (it fails with the message if something is missing):

```
APP_VARIANT=production REVENUECAT_ANDROID_API_KEY=goog_xxx GOOGLE_SERVICES_JSON=./google-services.json npx expo config --type public > /dev/null && echo OK
```

## 3a. A test build you can click through with no accounts (qa)

`npx eas-cli@latest build --profile qa --platform android` makes a **standalone APK with a simulated store**: the paywall shows sample plans, "buying" works instantly, and the developer tools on Today (jump to the next day, milestone previews, lock again) are available. A thin label across the top of every screen says **QA BUILD · PURCHASES ARE SIMULATED**, and Settings shows "(QA build)" after the version. It needs no RevenueCat key, no Firebase file and no Play account, only the Expo login and project from section 1.

It is for trying the app, never for release: it is not in the `submit` section of `eas.json`, it ignores every store key, and a production build can never be a QA build. Real purchases and real analytics can only be tested with the `preview` build below.

To make one on your own computer instead (Android SDK and Node installed): `APP_VARIANT=qa npx expo prebuild --platform android`, then `cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a`. The APK is in `android/app/build/outputs/apk/release/`.

## 3. A production-like test build first (preview)

1. `npx eas-cli@latest build --profile preview --platform android` builds an installable **APK** (same code, keys and config as production).
2. Download it from the link, then check it from a computer with the Android SDK (`ANDROID_HOME` set):
   `node scripts/check-release-apk.mjs path/to/app.apk --version 1.0.0`
   It checks the package id, version, **target API 36** (Google Play's requirement for new apps since 31 August 2026), that the build is not debuggable, the permission list (no ad ID, exact alarm, overlay, accessibility, storage, location, camera...), and 16 KB native-library alignment (also a Play requirement). It must print `OK`.
3. Install it on your phone and run the QA scripts in `docs/setup/` (`android-qa-test.md`, `android-screen-time-test.md`, `android-notifications-test.md`). Purchases need the Play track in section 6.

## 4. Signing

The first production build asks whether EAS should generate an Android keystore. Say **yes**. EAS keeps it for you; it acts as your **upload key**. Google Play App Signing then holds the real app-signing key and re-signs what you upload (Play enrols new apps in Play App Signing). This is the setup you want: if the upload key is ever lost, Play support can reset it; a lost app-signing key cannot be replaced.

- After the first build, run `npx eas-cli@latest credentials --platform android`, pick the production profile and download a **backup** of the keystore. Keep it (and its passwords) somewhere safe and **out of git** (`*.keystore` and `credentials.json` are ignored).
- Do not change the application id (`com.uppercrustlabs.quitscroll`) after the first upload. It is permanent on Play.

## 5. Production build (an app bundle)

`npx eas-cli@latest build --profile production --platform android`

- The result is a signed `.aab` (an app bundle: Play builds the right APK for each phone from it).
- The version **name** comes from `app.config.ts` (`1.0.0`). The version **code** is kept and increased by EAS on every production build (`appVersionSource: remote`, `autoIncrement`). See it with `npx eas-cli@latest build:version:get --platform android --profile production`. If you ever upload an app bundle by hand first, run `npx eas-cli@latest build:version:set` so EAS starts above it.
- Each production build counts toward the 15 a month. Run `npm run check` and the preview checks first so a build is not wasted.

## 6. Play Console: create the app, upload, test on the internal track

1. Create the app in Play Console (name QuitScroll, app, free, English) and complete the setup tasks. Everything to enter is in `store/play-console-checklist.md`, `store/listing.md` and `store/data-safety.md`.
2. **First upload.** Two ways, pick one:
   - **With EAS Submit** (needs the service account below): `npx eas-cli@latest submit --profile production --platform android`. It uploads the latest build to the **internal testing** track as a **draft** release (`eas.json`: `track: internal`, `releaseStatus: draft`). Open Play Console → Testing → Internal testing, check the release and press **Roll out**.
   - **By hand:** download the `.aab` from the build page on expo.dev and upload it under Testing → Internal testing → Create new release. Paste the text from `store/release-notes/en-US.txt` as the release notes.
3. **Testers.** Testing → Internal testing → Testers: add the Gmail accounts, copy the opt-in link, open it on the phone, and install from Google Play. Add the same accounts as licence testers (Setup → License testing) so purchases cost nothing.
4. Run a real subscription test (`RELEASE_CHECKLIST.md`, section 4): start a trial, restore on a second phone, cancel in Google Play.

### Service account for EAS Submit (only if you use `eas submit`)

Expo's guide has the click-by-click steps: <https://expo.fyi/creating-google-service-account>. In short: in Google Cloud create a service account and a JSON key, then in Play Console → Users and permissions invite the service account's email and give it the permissions the guide lists (releasing to testing tracks and managing the app's releases). Use a **separate** account from the one RevenueCat uses, so each has only the permissions it needs. Give the key to EAS once, either on expo.dev (Credentials → Android → your app → Service credentials → Google service account key for Expo Submit) or with `npx eas-cli@latest credentials --platform android`. It is stored on your Expo account; never commit the JSON (`*service-account*.json` is ignored). Non-interactive runs fail if no key is assigned.

## 7. Go live

1. When the internal test is clean, promote the release: Testing → Internal testing → Promote release → Production (or a closed track first).
2. Use a **staged rollout** (start at 10–20%) so a problem reaches few people.
3. Google reviews the first release; it can take a few days. Watch the Play Console inbox and the policy status.
4. Follow `RELEASE_CHECKLIST.md` section 6 for the first week.
5. When the listing is live, put its URL in `brand.storeUrl` (shown on share cards) and ship the next version.

## 8. The next release

1. Change `version` in `app.config.ts` and `package.json` (for example `1.0.1`), update `CHANGELOG.md` and `store/release-notes/en-US.txt`.
2. `npm run check`, then preview build and `scripts/check-release-apk.mjs`, then production build and submit.
3. If only paywall text or prices change, no release is needed (RevenueCat offering metadata and Play prices).

## If a build fails

| Message or symptom | Cause and fix |
|---|---|
| "Production build is missing: REVENUECAT_ANDROID_API_KEY..." | Add the variable to the **production** environment (section 2). |
| "Production build is missing: GOOGLE_SERVICES_JSON" | Add the file variable; check that the Firebase Android app uses `com.uppercrustlabs.quitscroll`. |
| Build crashes on start, RevenueCat error | The Test Store key got into `preview` or `production`. Remove it. |
| "Google Service Account Keys cannot be set up in --non-interactive mode" | Assign the key first (section 6), or run `eas submit` interactively. |
| `eas submit` is refused for the app | The app does not exist in Play Console yet, or the service account has no access to it. |
| Play rejects the upload for version code | Run `build:version:get` / `build:version:set` (section 5). |
| Long wait in the queue | Normal on the free plan at busy times. |
