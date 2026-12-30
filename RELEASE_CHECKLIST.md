# QuitScroll release checklist

Work top to bottom. Each item says how to check it. `[ ]` = you (or I, in a milestone) still need to do it. Items marked **(me)** I can do in the repository; the rest need your accounts or a phone.

## 1. Code freeze (me)

- [ ] `npm run check` passes: typecheck, lint, Prettier, all Jest suites, date tests in four time zones.
- [ ] `npx expo-doctor` reports no issues.
- [ ] `npx expo export --platform android` succeeds (the Hermes bundle is about 6.7 MB).
- [ ] `npm run check:legal` says the legal documents are up to date.
- [ ] The Kotlin tests pass: `cd android && ./gradlew :usage-stats:testDebugUnitTest` (after `npx expo prebuild --platform android`).
- [ ] Merged **release** manifest permissions are exactly: `INTERNET`, `ACCESS_NETWORK_STATE`, `PACKAGE_USAGE_STATS`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE`, `WAKE_LOCK`, `com.android.vending.BILLING`, plus Google Play services and launcher-badge ones from libraries. None of: `AD_ID`, `ACCESS_ADSERVICES_*`, `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, `SYSTEM_ALERT_WINDOW`, `QUERY_ALL_PACKAGES`, accessibility, storage, foreground-service. Check with `./gradlew :app:processReleaseMainManifest`, then read `app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml`.
- [ ] Version bumped in `package.json` and `app.config.ts`, kept equal (a test checks it; the Play version code is automatic, see section 5).
- [ ] `CHANGELOG.md` and `PLAN.md` status are current.

## 2. Accounts and keys

- [ ] EAS project created and `EAS_PROJECT_ID` set in `app.config.ts` (README, "First Android dev build").
- [ ] EAS **production** environment has `REVENUECAT_ANDROID_API_KEY` (the `goog_` key) and the `GOOGLE_SERVICES_JSON` file variable. It does **not** have `REVENUECAT_TEST_STORE_KEY` (RevenueCat crashes release builds that carry it).
- [ ] Firebase project has the Android app `com.uppercrustlabs.quitscroll`; Google Analytics data retention is 14 months or shorter; Google signals and ad personalisation are off.
- [ ] Play Console and RevenueCat are set up as in `docs/setup/play-and-revenuecat.md`; the three subscriptions are active; the entitlement is `pro`; the offerings are `default` (Current) and `exit_offer`.

## 3. Content and assets

- [ ] App icon, adaptive icon, splash and **notification icon** are final (`assets/images/`). Today they are placeholders you can keep for launch.
- [ ] Store graphics (`store/graphics/`): compare the 8 screenshots with the app on a phone and retake any that differ (`store/listing.md`).
- [ ] Legal documents reviewed by a lawyer, hosted at public URLs (`docs/setup/legal-and-store.md`).
- [ ] Listing text and Data safety answers entered in Play Console and checked against the live forms (`store/`).
- [ ] No placeholder text remains: search the app for "TODO", and read the paywall copy in RevenueCat's offering metadata.

## 4. Device QA (you, with a phone)

Run the scripts, in this order, on at least two phones (one Android 13+ and one older or a Samsung/Xiaomi). Note the phone, Android version and anything odd.

- [ ] Quick look first: install the `qa` build (`docs/setup/release.md` §3a): simulated store, day-jump developer tools, no accounts needed.
- [ ] `docs/setup/android-qa-test.md`: layout on a small phone, large text, TalkBack, offline, interruptions, Crashlytics.
- [ ] `docs/setup/android-screen-time-test.md`: Usage access and accuracy against Digital Wellbeing.
- [ ] `docs/setup/android-notifications-test.md`: reminders, trial reminder, Settings.
- [ ] A real subscription test with a licence-tester account on the internal track: start a trial, restore on a second phone, cancel in Google Play, see the app lock again after the period ends.
- [ ] Install the **release** (not debug) build from the internal track and run the quiz → paywall → Today path once. Debug and release differ (no dev menu, minified, different signing).

## 5. Build and submit (M10)

Step-by-step commands and screenshots-level detail: `docs/setup/release.md`.

- [ ] `npx eas-cli@latest build --profile preview --platform android` → `node scripts/check-release-apk.mjs app.apk --version <version>` prints `OK` (package, version, **target API 36**, not debuggable, permissions, 16 KB alignment).
- [ ] `npx eas-cli@latest build --profile production --platform android` produces a signed `.aab` (EAS manages the upload key; Play App Signing is on). Version code auto-increments (`appVersionSource: remote`). Back up the keystore (`eas credentials`).
- [ ] `npx eas-cli@latest submit --profile production --platform android` (or a manual upload) creates a **draft** release on the **internal** track; check it in Play Console and press Roll out. Paste `store/release-notes/en-US.txt` as the notes.
- [ ] Pre-launch report in Play Console shows no crashes or blocking accessibility issues.
- [ ] Promote internal → closed or production with a **staged rollout** (start at 10–20%).

## 6. First week after launch

- [ ] Crashlytics: crash-free users stay above 99%; fix anything new before widening the rollout.
- [ ] Play Console → Android vitals: ANR rate and crash rate under Google's bad-behaviour thresholds.
- [ ] Firebase Analytics: look at the onboarding step funnel, paywall views → trial starts → purchases, and the exit-offer conversion. Remember analytics is off by default in the EU/EEA, UK and Switzerland.
- [ ] RevenueCat: subscriptions are appearing, renewals and trial conversions look sane.
- [ ] Reviews and the `contact@uppercrustlabs.com` inbox: answer within the times promised in the Privacy Policy (7 days to acknowledge, 30 to resolve).

## 7. If something goes wrong

- **Bad crash or broken purchase:** halt the staged rollout in Play Console, fix, ship a patch build, resume. A halted rollout does not affect people who already have the update.
- **A wrong word in the paywall:** change the offering metadata in RevenueCat (no release needed). Anything that fails the copy rules is ignored by the app.
- **A price problem:** change prices in Play Console (never in code).
- **Legal text wrong:** edit `legal/*.md`, run `npm run build:legal`, ship a release and re-upload `site/`.

## 8. Later: iOS

Needs an Apple Developer account, the Screen Time / FamilyControls entitlement (Apple must approve it; until then iOS uses manual check-ins), App Store privacy labels, and iOS-specific notification and purchase tests. See `PLAN.md` §9.
