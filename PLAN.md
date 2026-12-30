# PLAN.md — QuitScroll ("Quit Doomscrolling")

Publisher: Uppercrust Tradecom LLP · Android first, iOS later · Status date: 2026-11-27

## 0. Status

| M | Milestone | Status |
|---|-----------|--------|
| — | Plan | Approved 2026-11-27 |
| 1 | Foundation | **Done — awaiting your go-ahead** |
| 2 | Onboarding quiz | **Done — awaiting your go-ahead** |
| 3 | Share cards | **Done — awaiting your go-ahead** |
| 4 | Paywall (RevenueCat) | **Done in code — needs your Play/RevenueCat setup and device test** |
| 5 | Core app | **Done — awaiting your go-ahead** |
| 6 | Android screen time | **Done in code — needs a test on your Android phone** |
| 7 | Notifications + settings | **Done in code — needs a test on your Android phone** |
| 8 | Legal + store prep | **Done — needs a lawyer's review and your hosting choice** |
| 9 | Polish + QA | **Done in code — needs your device QA** |
| 10 | Release build | **Done in code — needs your Expo, Firebase and Play accounts to produce the signed bundle** |
| + | Onboarding and paywall redesign (1.1.0) | **Done in code — needs your look on a phone and real funnel data** |

Working agreement: after each milestone I run it, test it, summarise, update this table + `CHANGELOG.md`, and stop for your go-ahead.

---

## 1. Decisions I need from you

**Blocking M1 (answer before I start):**

1. ~~App name + Android package ID.~~ **Resolved:** name `QuitScroll`, `applicationId` `com.uppercrustlabs.quitscroll` (permanent after the first Play upload).
2. **How Android dev builds get made.** This container has Node 22 but **no Android SDK/adb**, so I can't produce or run an APK here. I can verify everything except on-device behaviour (tsc, lint, Jest, `expo prebuild`, `expo export`). Options: (a) **EAS Build** — Expo account; free tier has queue limits, paid plans exist, so I need your OK as a paid-service question; (b) you build locally with Android Studio. Default: (a) free tier for dev builds, you install on your phone.
3. **Firebase project + `google-services.json`** for the package ID above. Without it the Android Gradle build fails. Default: M1 wires Firebase behind a build flag; a console/no-op analytics provider runs until you supply the file.

**Needed later (defaults apply if you don't answer):**

4. **Folder naming.** Expo Router requires its routes in `app/`. Default: `src/app/` = routes only (thin), `src/core/` = reusable template, `src/product/` = app-specific code (quiz config, plan, Today, Progress, Urge). This reads "app-specific code" in your brief as `product/`.
5. **Under-18 users.** Brief says adult audience. Default: age question includes "Under 18" → polite exit screen, no data kept. Play target-audience form set to 18+.
6. **Analytics vs "screen time never leaves the device".** `result_viewed(years)` is derived from screen time. Default: for the *measured* path, send only `source: "measured"` and no years value; for self-reported, send years rounded into 2-year buckets. Per-app usage and daily totals are never sent.
7. **Consent for UK/EEA analytics.** Firebase Analytics generally needs consent under UK GDPR/PECR. Default: region-gated consent screen in `core/` (via `expo-localization`); analytics off until accepted in those regions. India/US/CA/AU: on, disclosed in policy.
8. **Android Auto Backup.** On by default; it would copy the local DB to the user's Google Drive and weaken the "local only" statement. Default: `allowBackup=false` (trade-off: streak lost on phone migration).
9. **Onboarding A/B without a release.** Bundled config satisfies "no code changes". Delivering variants remotely needs Firebase Remote Config (new dependency). Default: bundled config + an `ExperimentProvider` interface; add Remote Config later if you want it.
10. **Target, score and streak definitions** (§3.3) are my proposals — please read and amend.
11. **Play account type.** Organisation accounts skip the closed-testing gate (new personal accounts need 12 testers for 14 days before production). Org accounts need a D-U-N-S number. Which do you have?
12. **Where to host privacy/terms pages.** Default: static HTML under `uppercrustlabs.com/<app>/…` if you own it, else GitHub Pages (free).
13. **Prices.** Not in code. You set weekly/annual/exit-offer prices in Play Console (India has its own price points). Default highlighted plan: weekly with trial, via RC offering metadata `default_package`; flip without a release.

---

## 2. Architecture

### 2.1 Layout

```
src/
  app/                 # Expo Router routes: (onboarding) (paywall) (app) groups — wiring only
  core/                # reusable template; imports nothing from product/ or app/
    onboarding/        # flow engine, step types, progress bar, transitions, haptics
    paywall/           # offerings, plan cards, timeline, exit offer, restore
    entitlement/       # useEntitlement(), RC wrapper
    analytics/         # typed track(), providers (firebase | console | noop)
    legal/             # privacy/terms screens rendered from markdown
    share/             # share-card engine (view-shot + share sheet)
    storage/           # SQLite wrapper, migrations, kv
    theme/             # tokens.ts (single file), ThemeProvider
    config/            # config types + loader + experiment interface
  product/             # app-specific
    config/            # quiz.ts, plan.ts, copy.ts, calc.ts constants, brand.ts
    domain/            # years calc, plan personaliser, phone score, streaks (pure, tested)
    features/          # today, plan, urge, progress, checkin, settings
modules/usage-stats/   # local Expo module (Kotlin) — UsageStatsManager
legal/                 # markdown sources → in-app screens + hosted HTML
store/                 # data-safety.md, listing.md
```

### 2.2 Core / product boundary
- ESLint `no-restricted-imports` blocks `core → product|app` imports. CI-style check in `npm run lint`.
- `core/onboarding` ships generic step types (`hook`, `single`, `multi`, `slider`, `scale`, `analyzing`, `permission`, `custom`). Product registers custom renderers (`result`, `planPreview`, `shareResult`) through a step registry.
- Theme: `core/theme/tokens.ts` is the one theme file (colours, type, spacing, radii). Product overrides only through `product/config/brand.ts` (accent, name, font family).

### 2.3 Config system
- Quiz, copy, plan tasks and constants are typed TS objects with JSON-serialisable shape. Steps have stable `id`s; order is an array; optional `showIf` (e.g. hide "Check my real number" off-Android).
- Variants: `config.onboarding.variants = { control: [...ids], b: [...ids] }`. Sticky assignment stored locally, sent as a user property.
- Jest "config integrity" tests: unique ids, every option has copy, plan has exactly 30 days, all referenced step ids exist.
- **Copy lint test**: scans all copy/config strings for banned terms (addiction, treat/treatment, cure, therapy, disorder, diagnose, anxiety, depression, mental health…). Fails the build on a hit.

### 2.4 Data
- `expo-sqlite` only (structured tables + its kv-store for small settings). No MMKV: one fewer native dependency.
- Tables: `answers`, `plan_state`, `task_completions`, `urges`, `usage_daily` (date, package, ms), `checkins` (manual hours), `settings`. Versioned migrations.
- Dates stored as local `YYYY-MM-DD` strings (DST/timezone safe). Delete-all wipes DB, cancels notifications, resets analytics instance.

### 2.5 Analytics
- `track<K extends keyof EventMap>(name: K, props: EventMap[K])`. Core events typed in `core/analytics`; product events extend via declaration merging.
- Providers: Firebase, Console (dev), Noop (tests). Swap in one place.
- Firebase: disable advertising-ID collection (smaller Data safety footprint). Mind limits: 40-char names, 25 params.
- Funnel design: `onboarding_step_viewed {step_id, step_index, variant}` on each screen; `paywall_viewed {variant}`; `plan_selected {package_id}`; etc., exactly as your list in §6.

### 2.6 Entitlement and gating
- Single `useEntitlement()` → `{ status: loading | active | trial | grace | billing_issue | expired | none, isEntitled, expiresAt, willRenew }`.
- Expo Router `Stack.Protected` guards: not onboarded → `(onboarding)`; onboarded and not entitled → `(paywall)`; entitled → `(app)`.
- `loading` shows splash (never flash the paywall at an entitled user). Offline uses RC's cached CustomerInfo; offline with nothing cached → blocking "connect to verify" screen with retry + restore.

---

## 3. Key logic

### 3.1 Shock calculation (pure, tested; constants in `product/config/calc.ts`)
```
LIFE_EXPECTANCY = 80
AGE_MIDPOINTS   = { "18-24": 21, "25-34": 29.5, "35-44": 39.5, "45-54": 49.5, "55-64": 59.5, "65+": 70 }
remaining_years = max(MIN_REMAINING_YEARS, LIFE_EXPECTANCY − age_midpoint)   // MIN = 5, guards 65+/config edits
years_on_phone  = daily_hours × remaining_years / 24
days_per_year   = daily_hours × 365 / 24
```
- Slider caps at 12 ("12+"). Rounded to 1 decimal for display; unit tests cover boundaries, every age bucket, and 0/12+ hours.
- Per-goal equivalents: `GOAL_EQUIVALENTS` config (hours-per-unit + singular/plural copy per "time back" choice). **Computed per year**, not over the remaining life ("That's enough time every year to learn the basics of 10 new languages"): your "3 languages" example only works at a per-year scale. Hours-per-unit are rough approximations, kept ≤ 365 so even 1 h/day yields at least one unit; the small print reads *"An estimate from your answers and an 80-year life expectancy."*
- Note: the formula uses all 24 h of a day (share of remaining life), not waking hours. I implement exactly as specified.

### 3.2 Plan personalisation
- **Built in M2** (the plan preview needs it). 30 day-slots, each with a default task and optional tagged variants (`goals`, `scrollWindows`, `apps`) plus a `difficulty` of 1–3. A tagged variant only qualifies when the answers match; best match score wins; ties go to the difficulty closest to the user's commitment (casual 1, serious 2, all-in 3). Placeholders `{app}` and `{timeBackStep}` come from the quiz, e.g. fitness → "a 10-minute walk or workout".
- Same input → same plan (unit-tested).

### 3.3 Target, score, streak (**proposals — please confirm**)
- **Baseline** = measured 7-day average (if usage access granted) else self-reported hours.
- **Day-30 target** = baseline × (1 − reduction); reduction by commitment: casual 25%, serious 40%, all-in 55% (config). Daily target glides linearly. Projected chart + "win back X hours a week" = (baseline − day-30 target) × 7.
- **Phone score (0–100)**: ≤ target → 100; at baseline → 50; ≥ 1.5× baseline → 0; piecewise linear. Live through the day (usage so far vs. target); the day's final value is stored at rollover.
- **Hours won back** = Σ max(0, baseline − actual) over completed days.
- **Streak**: a day counts when that day's task is marked complete (works for tracked and manual users). Longest streak stored. Plan day N unlocks on calendar day N; missed days stay missed.

### 3.4 Android usage stats (M6)
- Local Expo module `modules/usage-stats` (Kotlin): `hasAccess()`, `openAccessSettings()`, `getInstalledPackages(packages)`, `getDailyUsage(dayBoundaries[], packages[])`. JS passes local-midnight boundaries, so daylight-saving days are cut correctly and the native side holds no time-zone logic.
- Totals come from `queryEvents` (foreground/background pairs), not `INTERVAL_DAILY` buckets. Pure aggregation (`UsageAggregator`) is separate from the Android calls and unit-tested on the JVM.
  - Day total = union of time any app was in the foreground, with the launcher, QuitScroll and System UI left out, so it matches what people expect from "screen time".
  - A 6 h look-back catches a session that began before midnight; a session is capped at 12 h so a missing "paused" event cannot invent a day.
  - Per-app time is returned only for the packages asked for (the apps picked in the quiz). Games and "something else" count toward the total only.
- Android keeps roughly 7 days of event detail, so the app reads the last 7 days on launch and on return, and today every minute while the app is open, and stores them in `usage_daily` (tracked rows beat manual ones; an empty read never overwrites a check-in).
- Package visibility: `<queries>` lists only the quiz apps (a test keeps the manifest and `product/config/usage.ts` in step), **not** `QUERY_ALL_PACKAGES`.
- Permission: AppOps check; deep link `ACTION_USAGE_ACCESS_SETTINGS` for our package, falling back to the general list and then Settings. The app re-checks whenever it returns to the foreground.
- Flow: our own explainer (what is read, stays on the phone) → Android's list → back in the app. "Not now" at any point falls back to the manual check-in, and the Today card is not shown again.
- No Accessibility Service, no overlay permission, no foreground service in v1.

### 3.5 Paywall design — **recommendation: custom paywall driven by RevenueCat offerings**
- Why:
  - Hard-gate flow, hardware-back handling, exit-offer sequencing and per-step analytics need full control.
  - RC Experiments swap *offerings*, so price/package A/B works with any UI.
  - Offering `metadata` JSON carries remote copy, benefit lines and `default_package`.
  - No extra dependency; it becomes a reusable `core/paywall`.
- Cost: no RC visual editor. RC Paywalls (`react-native-purchases-ui`) can inject custom variables, so personalisation alone isn't the deciding factor. Reconsider if non-engineers should edit layouts; it would be a new dependency needing your approval.
- Contents: personalised headline, 3–4 benefits, trial timeline (Today / Day 2 reminder / Day 3 ends), social-proof placeholder, weekly + annual cards (annual saving computed from live prices), restore, terms/privacy links, price/renewal/cancel disclosure under the CTA (Play subscription-disclosure requirement).
- Exit offer: Android back/swipe on the paywall → modal with a **separate RC offering** (`exit_offer`, id configurable) → on dismiss return to paywall; shown once per paywall session. Still locked without purchase.
- Lifecycle: pending (cash/delayed payment in India), user-cancelled, errors, already-owned, restore, expired, grace period, billing-issue banner. Offerings fail to load → retry state; no hard-coded prices.
- Pre-Play-products: code against RC's test/mock path; real billing can only be proven via Play internal testing + license testers.

---

## 4. Milestones

**M1 — Foundation**
- Scope: Expo (latest stable SDK at start) + TS + Router, `expo-dev-client`, prebuild; layout §2.1; theme tokens; route groups with placeholder screens; analytics wrapper + Console provider (+ Firebase behind flag); config loader; ESLint/Prettier/Jest/RNTL; boundary lint rule; `CHANGELOG.md`.
- Verify here: tsc, lint, Jest, `expo prebuild`, `expo export`. On device: you install the dev build.
- Needs from you: decisions 1–3.
- **Result (2026-11-27):** done. Expo SDK 58, 14 Jest suites / 60 tests, tsc, ESLint, Prettier, `expo-doctor` (20/20), `expo prebuild` (with and without Firebase) and `expo export` (Android bundle) all pass. Not verified: a real APK build and on-device run (no Android SDK here). See `CHANGELOG.md`.
- **Still needed from you:** EAS login + project ID, `google-services.json` (README has steps), then install the dev build and confirm the onboarding → paywall → app placeholder flow on your phone.

**M2 — Onboarding quiz**
- Scope: 16 screens (hook, 9 questions, analysing, result, share-card slot, plan preview, notification explainer, paywall slot), progress bar, Reanimated transitions, haptics, answer persistence + resume after kill, `calc.ts` with tests, analysing screen (3–5 s, ticking checklist), result screen with big-number styling.
- Tests: calc, config integrity, copy lint, RNTL for select/multi/slider steps and resume.
- Needs: Lottie assets (or I use placeholders), decisions 5–6.
- **Result (2026-11-27):** done. 14-step flow: hook, age (with the under-18 gate), screen time, scroll times, apps, feeling, time back, goal, past attempts, commitment, analysing, result, plan preview, notification explainer. The paywall is the `(paywall)` route that follows. 26 Jest suites / 154 tests (including a full hook-to-completion run over the real quiz config), tsc, ESLint, Prettier, `expo-doctor`, `expo export`, `expo prebuild` all pass.
- **Layout check:** every step fits a 360×640 viewport (status bar 24 + 3-button nav 48) with no scrolling, measured in an out-of-repo web render with the real Manrope font. It approximates Android; re-check on a real phone (emoji and font metrics differ).
- **Moved or deferred:** the 30-task plan and its selector were pulled forward from M5. The share-card step (screen 13) is added in M3, so the funnel has 14 steps until then. "Check my real number" is configured but stays hidden until the M6 module supplies the measuring handler. No Lottie art yet (type-only screens).
- **Added:** `expo-asset` (required peer of `expo-font` and `expo-sqlite`), one analytics event `notification_permission {granted}`, a `question` text variant (28 pt) for onboarding titles.

**M3 — Share cards**
- Scope: `core/share` engine; fixed-size offscreen render (1080×1920 story + 1080×1080 square), result card, milestone card (7/14/30), share sheet, `result_shared` / `milestone_shared` events.
- Risks handled: font loading before capture, Android view-shot quirks, temp-file cleanup.
- Needs: logo/wordmark, decision on `expo-sharing`.
- **Result (2026-11-27):** done. `core/share` (card frame, scaling text, preview panel, capture + share), result card and day 7/14/30 milestone cards in story (1080×1920) and square (1080×1080), a "Share your number" step (screen 13, so the quiz is now 15 steps), and a milestone share route `(app)/milestone/[day]` that Today (M5) will open with real numbers. 32 Jest suites / 195 tests, tsc, ESLint, Prettier, `expo-doctor`, `expo export`, `expo prebuild` pass. The permission list is unchanged (no storage permissions).
- **How capture works:** the shared image is a separate full-size copy of the card rendered off-screen, so the visible preview can be any size. `captureRef` sizes are in logical pixels, so the target is divided by the device pixel ratio to get exactly 1080 px. The PNG goes to the app cache and is deleted at the next capture or two minutes after the sheet opens (not at once: the receiving app reads it after the user picks it). Text on cards ignores the system font scale so the image looks the same on every phone.
- **Not verifiable here (needs your phone):** that the off-screen card captures correctly on Android (`collapsable={false}`, laid out at `left: -10000`), the image sharpness, and the share sheet itself. Android never says which app was chosen or whether the user finished, so `result_shared` / `milestone_shared` mean "share sheet opened", with a `format` of `story` or `square`.
- **Placeholders:** the Q logo is vector and generic; no store URL on cards until the Play listing exists (set `brand.storeUrl`). Dev builds show three "Milestone card, day N (dev only)" buttons on the Today placeholder to preview the milestone cards.

**M4 — Paywall**
- Scope: RC configure + offerings, paywall (§3.5), exit offer, `useEntitlement()`, guards, restore, lifecycle states, all paywall analytics events.
- Tests: RNTL with mocked `react-native-purchases` for each state; guard routing tests.
- Needs: Play app + subscription products, RC project, license testers, internal test track (step-by-step instructions when we get here).
- **Result (2026-11-27):** the whole flow is built and tested against a fake store and mocked SDK; **no real purchase has been made** (no Play app or RevenueCat project exists yet). 43 Jest suites / 321 tests, tsc, ESLint, Prettier, `expo-doctor`, `expo export`, `expo prebuild` pass. Step-by-step setup and a device test checklist: `docs/setup/play-and-revenuecat.md`.
- **Built:** custom paywall from RevenueCat offerings (weekly + annual, store prices, computed saving, 3-day trial read from the store, timeline from the real trial length, restore, terms/privacy links, disclosure of price/period/renewal); remote copy and default plan via offering metadata (copy-linted); no close button, with the exit offer (separate `exit_offer` offering) on the first back press, once per session; all paywall analytics events; one `useEntitlement()` with statuses loading / unverified / active / trial / grace / billing_issue / expired / none; gate routes onboarding → paywall → app, plus a "can't check your subscription" screen when offline with nothing cached; grace-period banner in the app; terms/privacy placeholder pages (real text in M8).
- **Handled lifecycle:** cancelled purchase (no error), pending Google Play payment (message, unlocks when it completes), already-owned (auto-restores), network/store/not-allowed/unavailable errors, paid-but-not-unlocked (config error message), expired trial (back to the paywall), billing issue, and Google Play's renewal gap (a just-expired subscription still set to renew keeps access for 6 h instead of bouncing a paying user).
- **Decisions you should know about:** onboarding no longer waits on the store. `REVENUECAT_TEST_STORE_KEY` is honoured only in development builds (RevenueCat crashes release builds that carry it, including Play internal testing). Cancelled purchases are reported as `purchase_failed {reason: "cancelled"}` so the funnel shows them. The trial "reminder" on the paywall timeline is a promise the app must keep: M7 schedules a local reminder the day before the trial ends (needs notification permission).
- **Layout:** plans, trial timeline, button, disclosure and links are visible without scrolling on 360×640 (with a 3-button nav bar); only the social-proof line can fall below the fold on the smallest screens.

**M5 — Core app**
- Scope: Today (score, task, streak, minutes saved), 30-day plan screen, urge button (60 s breathing/redirect, logs `urge_logged`), Progress (weekly chart vs baseline via `react-native-svg`, hours won, longest streak, urges resisted), manual check-in, milestone-card triggers.
- Tests: score, streak (DST/day rollover), hours-won, plan selector.
- **Result (2026-11-27):** done. 63 Jest suites / 464 tests plus a time-zone run in New York, Sydney, London and Kolkata (`npm run test:tz`), tsc, ESLint, Prettier, `expo-doctor`, `expo export`, `expo prebuild`. Not run on a device. Screens checked in a web render at 360×640 (tab bar and nav bar allowed for).
- **Built:** a three-tab app (Today, Plan, Progress) plus the urge exercise, the screen-time check-in and the milestone share screen.
  - **Today:** day N of 30, phone score ring, today's task with "Mark as done", streak, minutes saved, hours won, milestone card at day 7/14/30, a yesterday check-in prompt when it was missed, and a completed state after day 30. "I want to scroll" is pinned at the bottom so it is always in reach.
  - **Plan:** all 30 days as done / today / missed / locked.
  - **Progress:** hours won back, current and longest streak, urges resisted, tasks done, and the last 7 days as bars against your usual day and today's target.
  - **Urge button:** 60-second paced breathing (4 s in, 1 s hold, 5 s out; six cycles) with a redirect idea from what you'd do with the time back. Finishing logs an urge resisted; stopping early (button or Android back) logs one that was not.
  - **Check-in:** the manual screen-time fallback (0–16 h), for today or yesterday; saving again replaces the number.
- **Data:** local SQLite with versioned migrations (`task_completions`, `urges`, `usage_daily`). `usage_daily` keeps manual check-ins and phone-tracked totals side by side, so M6 only has to write tracked rows; a tracked total wins over a manual one. The plan is stored as a snapshot when it starts, so an app update that rewords tasks never changes a plan in progress. Real SQL runs in the tests through Node's built-in SQLite.
- **Definitions I used (change any of them):**
  - **Day 1** is the day you first land in the app after the paywall. Day N unlocks on the Nth calendar day; missed days stay missed.
  - **Streak:** days where that day's task was marked done. It stays alive through today until midnight.
  - **Hours won back:** for each day with a screen-time number, baseline minus actual (never negative). Days with no number count for nothing.
  - **Minutes saved today:** shown only once you have today's number (a check-in), not from a partly finished day.
  - **Check-in slider** starts at your baseline, so saving without moving it gives a score of about 50.
- **Dev builds only:** the Today screen has a developer section (jump to the next day, reset the clock, preview the milestone cards, lock the app) so streaks, milestones and day 30 can be tried on a phone in minutes.
- **For M6:** per-app tracked totals and the "tracked beats manual" rule are in place; the Today score is live from whatever total exists for today.

**M6 — Android screen time**
- Scope: Kotlin module (§3.4), explainer + deep-link flow, per-app daily tracking for the picked apps, fallback, `usage_access_granted/denied`, "Check my real number" in onboarding wired to it.
- Tests: JS layer with mocked module; module logic reviewed against multiple OEM behaviours. Real verification on your device(s); I'll provide a short manual test script.
- **Result (2026-11-27):** done in code; not yet run on a phone (no emulator or device here).
  - Verified here: the Kotlin aggregation (15 JVM unit tests, run through Gradle), the full debug build of the app with the module (arm64; merged manifest adds only `PACKAGE_USAGE_STATS` for this feature, and `SYSTEM_ALERT_WINDOW` appears only in the debug build from React Native's dev template, to be confirmed absent in the M9/M10 release audit), 74 Jest suites / 549 tests, and the JS side: access flow, sync, "Check my real number", the explainer, Today / Progress states, a test that the manifest `<queries>` match the tracked apps, and DST-boundary tests in four time zones.
  - Not verifiable here: `UsageStatsManager` on a real phone (OEM behaviour, the Settings deep link, how closely totals match Digital Wellbeing). Test script: `docs/setup/android-screen-time-test.md`.
  - Data safety (M8): "App activity / app interactions" is read and **not** collected or shared (stays on device). The prominent disclosure is our explainer.
- **Decisions to confirm:** (1) day total excludes the launcher, QuitScroll and System UI, so it can read a little lower than Digital Wellbeing. (2) Games / other apps appear only in the total, not per app. (3) Only the five quiz apps are named in `<queries>`; adding an app means editing both config and manifest (a test fails if they drift).

**M7 — Notifications + settings**
- Scope: explainer then permission (Android 13+ `POST_NOTIFICATIONS`); daily task reminder at a chosen time + evening check-in (max 2/day). Local notifications can't compute content at fire time, so I schedule the next 7 days with each day's task title and reschedule on app open. Inexact schedules only (no `SCHEDULE_EXACT_ALARM`, which Play restricts).
- **Trial-end reminder:** after `trial_started`, schedule a local notification the day before the trial ends ("Day N-1: reminder" on the paywall timeline). The paywall already promises it; this must ship with M7.
- Settings: manage subscription (Play deep link), restore, notification times, reset plan, privacy, terms, contact, delete all data (does **not** cancel a subscription; the screen says so and links to Play).
- **Result (2026-11-27):** done in code; not yet run on a phone.
  - Built: `core/notifications` (local-notification client, schedule-diffing `reconcileReminders`, foreground policy) and `core/time/clock` (times of day); `product/domain/reminders` (pure planner), `product/reminders` (service, preferences, provider and sync hook); a **Settings tab** (4th tab) with reminders on/off and times (− / + steppers, no new dependency), automatic-tracking status, subscription status, manage in Google Play, restore, reset plan, privacy, terms, contact, version, delete all data. Reset and delete ask first; delete never touches the subscription.
  - Behaviour: the next 7 days are scheduled at the chosen times (morning: "Day N: task title"; evening check-in), topped up on every app open, on task completion and when anything changes. Today's morning reminder disappears once the task is done; today's evening one once the task is done and the screen time is known. Times are local wall-clock (kept across clock changes; four time-zone tests). Inexact delivery only, so no `SCHEDULE_EXACT_ALARM` (explicitly blocked in the config, absent from the merged release manifest).
  - Trial-end reminder: derived from the entitlement (trial, end date known, not cancelled), sent 24 h before the trial ends on its own "Subscription reminders" channel, shown even while the app is open. It is sent whatever the daily toggle says (it is a billing heads-up; the Settings screen says so) and needs only the system notification permission. Not scheduled if the user already cancelled.
  - Verified here: 86 Jest suites / 671 tests, tsc, ESLint, Prettier, date tests in 4 time zones, and the **release** merged manifest (permissions: `PACKAGE_USAGE_STATS`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE`, `WAKE_LOCK`, billing, Firebase; no overlay, accessibility, exact-alarm, storage or query-all). Not verifiable here: real delivery times (Doze, OEM battery savers), the notification icon on a device. Test script: `docs/setup/android-notifications-test.md`.
  - **Decisions to confirm:** (1) Settings as a fourth tab rather than a gear on Today. (2) The trial reminder ignores the daily toggle. (3) Reminders run out after 7 days without opening the app (local notifications cannot compute content at fire time). (4) Time ranges: task reminder 05:00–11:30, evening 17:00–22:30, 30-minute steps.
  - **Placeholders / for M8–M9:** the notification icon (`assets/images/notification-icon.png`, white ring) is a placeholder until you supply the brand mark. Firebase Analytics adds `AD_ID` and `ACCESS_ADSERVICES_*`: M8 must either declare advertising ID use in Play's Data safety form or remove the permission (we show no ads, so removing it is simplest). Users who decline notifications in onboarding never get the trial reminder the paywall timeline promises: consider asking again at purchase (M9).

**M8 — Legal + store prep**
- Scope: `legal/privacy.md`, `legal/terms.md` → in-app screens + hosted HTML from one source. Coverage: local-only data, analytics, RevenueCat, Google Play Billing, auto-renewal and cancellation, India DPDP + grievance officer (Rashmi Chatterjee), UK/EU GDPR, CCPA, Australian Privacy Act, PIPEDA; Kolkata jurisdiction.
- `store/data-safety.md` (draft answers), `store/listing.md` (short, full, 8 screenshot concepts leading with the shock result), content-rating and target-audience notes, category choice (Productivity/Lifestyle rather than Health & Fitness, to avoid health-app declarations — confirm).
- Caveat: Kolkata-courts clauses do not override mandatory consumer law in AU/UK/EU/CA. **Have a lawyer review** before publishing; I'm drafting, not giving legal advice.
- **Result (2026-11-27):** done.
  - **One source, two outputs.** `legal/privacy.md`, `legal/terms.md` and `legal/vars.json` (publisher, address, officer, email, date) → `npm run build:legal` → the in-app screens (`src/product/legal/generated.ts`, now with bold, bullet lists, tappable links and a "last updated" line) and self-contained hosted pages in `site/` (`index`, `privacy`, `terms`). A strict Markdown subset, so a typo fails the build; a test fails if the generated files are out of date.
  - **Policy content:** publisher, address, Grievance Officer and Kolkata courts as in the brief; local-only data and that screen time never leaves the phone; Firebase Analytics and Crashlytics; RevenueCat and Google Play Billing; no ads, no sale, 18+; rights for India (DPDP), UK/EU (GDPR), California, Australia and Canada; retention; international transfers. Terms: licence, subscription, free trial, auto-renewal, how to cancel, refunds, trial-reminder disclaimer, limits of liability, India law with Kolkata courts and a consumer-law carve-out.
  - **Privacy change made for the policy to be true (new in M8):** Settings → Privacy toggle "Share usage and crash data". Firebase now starts **switched off** (`firebase.json`); the app switches it on at launch according to the user's choice, defaulting to **off in the EU/EEA, UK and Switzerland** (by device region; unknown region counts as off) and **on elsewhere**. Advertising ID, Android ID and ad personalisation are off, and the `AD_ID` / `ACCESS_ADSERVICES_*` permissions are removed. Verified in the **merged release manifest** (no ad permissions; all Firebase collection flags false; permission list otherwise unchanged from M7). Delete-all-data resets the choice.
  - **Store prep (`store/`):** `listing.md` (title, short and full description, 8 screenshots led by the shock result, graphics list, category: Productivity), `data-safety.md` (draft answers for every Play Data safety question, with the two mappings I am least sure of marked), `play-console-checklist.md` (declarations, app-access text, Usage-access justification and video plan, health-declaration note, launch steps), `graphics/icon-512.png`. `docs/setup/legal-and-store.md` has the lawyer questions, how to edit and host the pages, and what you must supply. Tests check Play length limits, no medical wording, no price or emoji claims, subscription disclosure, 8 screenshots, and that the policy's claims match the app (Settings names, no ad ID, no cloud backup, publisher details).
  - **Research basis:** Google's Data safety help, Firebase's and Google Analytics' own disclosure pages and RevenueCat's privacy policy and DPA. RevenueCat publishes no ready-made Play answers, so the mapping is my reading.
  - **Not done / needs you:** lawyer review; hosting the `site/` pages (own domain recommended); feature graphic and screenshots; Play Console entries; set Google Analytics data retention to 14 months or less in the Firebase console.
  - **Decisions to confirm:** (1) analytics off by default in the EU/EEA, UK and Switzerland, with no opt-in prompt, only the Settings toggle. (2) Quiz answers (including how you feel after scrolling and past attempts) are sent to analytics in coarse form and the policy says so; drop them if you prefer. (3) Category Productivity, not Health & Fitness. (4) Terms §8: refund of the unused period if we end access without cause. (5) Response times promised to users: acknowledge within 7 days, resolve within 30. (6) Health-apps declaration: "no health features" is my recommendation; the breathing exercise is the one judgment call (see the checklist).

**M9 — Polish + QA**
- Scope: animations, haptics, empty/offline states, 5.5" no-scroll audit on every onboarding screen, accessibility labels and contrast, Crashlytics verified, `RELEASE_CHECKLIST.md`.
- **Result (2026-11-27):** done in code; the checks that need a phone are in `docs/setup/android-qa-test.md`.
  - **Layout audit** (every onboarding step, paywall in four states and the permission explainer, measured in a browser harness): at **360 × 640 (5.5")** every onboarding screen fits without scrolling and the paywall is fully visible; at **320 × 568** six quiz steps, the result, the plan preview and the paywall scroll, with the button pinned and every answer reachable. No clipped text, no sideways overflow, no touch target under 44 dp (the back chevron is 40 dp plus an 8 dp hit slop). Not a substitute for a real phone.
  - **Accessibility:** a test now walks every screen (Today, Plan, Progress, Settings, check-in, pause exercise, both legal pages, the error screen, the paywall and all 15 quiz steps) and fails on any button, link or switch without a name, or a screen without a heading; the audit is itself tested. A contrast test checks every text/background pair (all ≥ 7:1 on the main background, ≥ 4.5:1 everywhere) for the default and the product theme. Reduced motion is respected by the new animations.
  - **Robustness:** a root error screen (Expo Router `ErrorBoundary`) with Try again, reported to Crashlytics; links and settings never throw (no email app, blocked link); storage cannot crash startup: a database that will not open is deleted and recreated (reported), then falls back to memory for the session, and key-value storage falls back to memory. A smoke matrix renders every tab in seven states (new user, two weeks in, extreme values, perfect month, long after the plan, clock set back, after Reset plan) and fails on any "NaN", "undefined", "null" or unfilled placeholder.
  - **Polish:** Today's cards slide in one after another and "Task done" pops in; tab, switch and time-stepper haptics; "Check my real number", reminders and everything else unchanged.
  - **Free-trial reminder offer:** the paywall promises a reminder, which needs notifications. During a trial (not cancelled) with notifications off, Today now shows a card "Get a reminder before your trial ends": **Remind me** asks for permission (or opens Android settings if it can no longer ask), **No thanks** hides it for good.
  - **Crashlytics:** Today's developer tools (dev builds only) have "Send a test error" and "Trigger a test crash"; steps to confirm them in the Firebase console are in the QA script. Not verifiable without your Firebase project.
  - **Other checks:** `expo-doctor` 20/20, production export builds (Hermes bundle 6.7 MB), 102 Jest suites / 828 tests, date tests in four time zones.
  - **`RELEASE_CHECKLIST.md`** covers code freeze, accounts and keys, assets, device QA, build and submit, first week after launch, rollback, and iOS.
  - **Decisions to confirm:** (1) the trial-reminder card on Today. (2) A database that cannot be opened is wiped and recreated rather than crash-looping (the loss is reported; the alternative is a screen asking the user to reinstall). (3) Font size is not capped: very large text may scroll where today's screens are fixed, so check it on a phone. (4) Analytics events are not sent for the error screen (only Crashlytics, and only if crash data is on).
  - **Still placeholders / needs you:** notification icon, feature graphic and screenshots, the real-phone QA, a real subscription test.

**M10 — Release build**
- Scope: `eas.json` (development / preview / production), `app.config.ts` versioning (`appVersionSource: remote`, auto-increment), signed AAB via EAS-managed upload key + Play App Signing, EAS Submit to internal track.
- Needs: Play service-account JSON, final assets, your go on the paid-service question (EAS).
- **Result (2026-11-27):** everything that can be done without your accounts is done and verified. I cannot log in to Expo, sign with your key or reach Play from here, so the signed `.aab` is **not** produced; `docs/setup/release.md` is the step-by-step for that.
  - **Release configuration:** version **1.0.0** (`app.config.ts` and `package.json` kept equal by a test); the Play version code is left to EAS (`appVersionSource: remote`, `autoIncrement` on the production profile). Profiles: `development` (dev client APK), `preview` (production-like installable APK for testing), `production` (signed app bundle). EAS Submit goes to the **internal** track as a **draft** release, so nothing reaches testers until you press Roll out.
  - **Guard:** a production build now **refuses to build** without the RevenueCat Google Play key or the Firebase file (an app without the key can never unlock; one without Firebase has no crash reporting). The message names the variable and where to set it. Test Store keys are still ignored outside development. Secrets (`*.keystore`, `credentials.json`, `*service-account*.json`) are git-ignored.
  - **Verified here with a real release build** (production configuration, a dummy Firebase file and a dummy RevenueCat key, arm64 only): `:app:assembleRelease` succeeds; the APK is 40 MB, **target SDK 36** (Google Play's requirement for new apps since 31 August 2026), min SDK 24, not debuggable, version 1.0.0; the production config is embedded; **27 permissions with none forbidden**; all 31 native libraries (94 LOAD segments) are **16 KB aligned**, as Play requires. The check is now a script, `scripts/check-release-apk.mjs`, which you run on the `preview` APK from EAS; it is unit-tested.
  - **Store material:** `store/release-notes/en-US.txt` for the first release; the full listing and Data safety drafts are from M8.
  - **EAS cost:** the free plan is enough to launch (15 Android builds a month, low-priority queue with waits of 90+ minutes at busy times, 45-minute build limit; Expo Submit included). No paid service is needed. Figures from expo.dev/pricing when I checked.
  - **Not verified (needs you):** the cloud build itself, the EAS-managed upload key and Play App Signing, the first Play upload and review, a real subscription purchase, and everything in `RELEASE_CHECKLIST.md` section 4 on a phone.
  - **QA build (added 2026-12-24 at your request for a test build):** EAS could not be used from here (not logged in, no project, no store key or Firebase file), so I added a fourth build type, `qa` (`eas.json` profile `qa`, `APP_VARIANT=qa`): a standalone APK with the **simulated store**, the day-jumping developer tools and a "QA BUILD · PURCHASES ARE SIMULATED" label on every screen. Guards: it ignores every store key, is not in the `submit` section, a production build can never be QA (tests check both), and the fake unlock only works when explicitly enabled (default still `__DEV__` only). Built locally; details in `docs/setup/release.md` §3a.
  - **Decisions to confirm:** (1) First release as **1.0.0**. (2) Draft internal release first, promoted by hand. (3) Code shrinking (R8/ProGuard) stays **off**: it is the Expo default and cannot be tested without a phone; turning it on would shrink the app but needs device testing (a later release). (4) There are **no over-the-air updates** (`expo-updates` is not installed): every fix is a Play release. Adding EAS Update would be a new dependency and needs your approval. (5) No CI service is set up; `npm run check` is run by hand before each build.

**Onboarding and paywall redesign (1.1.0, 2026-12-29)**
- Scope: at your request, rebuild the path from first open to trial start around what is known to work. Full reasoning, evidence quality, sources and test ideas: `docs/onboarding.md`.
- **Flow:** 18 screens, still 9 questions. New: an interactive first screen (stop an endless feed), two short stories that use the user's own answers, a "life in squares" result, a matching win-back screen, a goal date on the plan, hold-to-commit, and a preview of the real reminder. Sharing moved from its own step to a button on the result.
- **Paywall:** trial timeline with real dates and the first charge, a working "Remind me", the price in full-strength text under the button, and a line saying a subscription is needed and how to cancel (Google Play asks for this; it was missing). The exit offer also appears after closing the Google Play sheet, once per session, and no longer says "one-time", which was not true.
- **After:** a welcome screen with the trial's end date and today's task; two quiet "your plan is ready" reminders for people who stop at the paywall.
- **Privacy fix found on the way:** if someone used "Check my real number", a range based on their measured screen time went to analytics, which the privacy policy says never happens. Analytics now learns only that it was measured.
- **Template:** `story` and `pledge` step types, progress phases, `UnitGrid`, `HoldButton`, `Glow` and `Reveal` live in `core/` and are driven by config.
- **Checked:** every onboarding screen and the paywall fit a 5.5" phone (360 × 640) without scrolling, in a browser harness. On a very small phone (320 × 568) some scroll with the button pinned; on the paywall the plan cards are then below the fold, with the price still under the button.
- **Decision for you:** the first thing to test is a yearly plan with a 7-day trial, preselected (Play Console and RevenueCat only, no release). See `docs/onboarding.md`.

**Store listing and ASO (2026-12-30)**
- `store/listing.md` is ready to paste; graphics are in `store/graphics/`; reasoning and test plan in `store/aso.md`.
- **For you:** compare the screenshots with the app on a phone; check keyword volumes in a tool; decide on an in-app rating prompt (`expo-store-review`, a new package).
- **Wording to fix with your OK:** the privacy policy's short version says quiz answers stay on the phone, while its details (correctly) say they are sent to analytics in coarse form.

---

## 5. Dependencies

**From your brief:** expo, expo-router, react-native, typescript, react-native-purchases, expo-sqlite, @react-native-firebase (app, analytics, crashlytics), expo-notifications, react-native-view-shot, react-native-reanimated, lottie-react-native, ESLint, Prettier, Jest, React Native Testing Library. Implied: `expo-dev-client`, `jest-expo`, `eslint-config-expo`.

**Not in your brief — I'll add only on your OK (all free/OSS):**
- `expo-sharing` — Android share sheet for image files (RN's `Share` can't send images on Android)
- `react-native-svg` — charts and card graphics
- `expo-haptics` — brief requires haptics
- `expo-localization` — region for consent gating and number formats
- `expo-build-properties` — Android config (`allowBackup`, SDK levels)
- `expo-web-browser` — open hosted legal pages
- `expo-application` — version in Settings
- `expo-font` + one `@expo-google-fonts/*` family — typography
- Optional later: Firebase Remote Config

**Services:** RevenueCat (you listed it; confirm current pricing tiers), Firebase Analytics/Crashlytics (free), Play Console ($25 one-time), EAS Build (free tier / paid), domain or GitHub Pages for legal pages.

---

## 6. Risks

| Risk | Mitigation |
|------|------------|
| Can't build/run Android here | EAS or your machine; I verify all non-device logic; manual test scripts for device-only steps |
| Play subscription policy (hard paywall) | Clear price/period/trial/renewal text near CTA, working restore, cancel instructions, no misleading UI |
| Health-claim / "years of life" copy | "Estimate" small print, copy-lint test, no medical vocabulary, non-health category |
| "Screen time never leaves device" vs analytics/backup/RC | Decisions 6 and 8; Data safety and policy scoped precisely |
| UK/EEA analytics consent | Decision 7 |
| Minors | Decision 5 |
| UsageStats OEM variance and accuracy | Events-based aggregation, fallback flow, multi-device manual test |
| Billing testable only through Play | RC Test Store for dev builds; Play internal track + license testers for real billing (checklist in `docs/setup/play-and-revenuecat.md`) |
| Paywall promises a trial reminder | M7 must schedule it; tracked in M7 scope |
| Reminder reliability on aggressive OEM battery managers | Re-schedule on open; document in Settings help text |
| Template ambition slowing delivery | Lightweight boundary (lint rule + registry), no premature plugin system |
| Play account type | Decision 11 |

---

## 7. Outside-the-code setup (step-by-step when each arrives)

- **M1:** Expo account (if EAS), Firebase project + Android app + `google-services.json`.
- **M4:** Play Console app, subscription products (weekly + 3-day trial offer, annual, exit-offer product), RevenueCat project + Google service credentials + entitlement + offerings (`default`, `exit_offer`), license testers, internal test track.
- **M8:** hosting for legal pages; Data safety form; content rating; target audience; ads declaration (none).
- **M10:** Play service-account key for EAS Submit; upload key.

---

## 8. v2 candidate: app blocking (not in v1)

Play requires, at minimum (verify current policy text before committing):
- **AccessibilityService:** Permissions Declaration Form in Play Console, in-app prominent disclosure with explicit consent (not just the privacy policy), no data use beyond the stated feature, demo video, and the service must not be mis-declared as an accessibility tool.
- **Overlay (`SYSTEM_ALERT_WINDOW`):** justify as core functionality; consent flow.
- **Foreground service** (Android 14+): declared service type plus justification.
- Risk is policy rejection, so v2 starts with a policy review and a lower-risk path (notification-based friction, focus timers) before blocking.

## 9. iOS (later)

- Screen Time access = FamilyControls / DeviceActivity / ManagedSettings. Needs Apple's **entitlement approval** (request via Apple Developer; distribution entitlement is gated). Usage data is only viewable inside a DeviceActivityReport extension; the JS app can't read raw numbers, so the Today score and baseline need a different design (e.g. self-report plus in-extension display).
- Swift native module + app extension via config plugin; RevenueCat uses StoreKit (same code); App Store subscription disclosure rules; privacy manifest and nutrition labels; no health claims.
- `core/` stays platform-neutral; Android-only code is isolated in `modules/usage-stats` behind a JS interface.

## 10. Assets I need from you

- Logo/wordmark for QuitScroll, accent colour preference (default: deep navy + one electric accent), app icon + adaptive icon
- Lottie files for hook/analysing (placeholders used until supplied), social-proof copy and real numbers when available
- Store screenshots (I'll produce device frames from real screens), feature graphic (1024×500)
- Domain/hosting for legal pages, support email confirmation (contact@uppercrustlabs.com)
