# Changelog

## Store listing (2026-12-30, no app change)

- New title, short and full description built around "stop doomscrolling" and "screen time"; says plainly that the app does not block other apps.
- Feature graphic, 8 captioned screenshots with alt text, and an icon variant to test (`store/graphics/`).
- `store/aso.md`: search results, alternatives, test plan, ratings and a video storyboard.
- Corrected a claim: the draft said quiz answers stay on the phone, but they reach analytics in broad form.

## 1.1.0 — Onboarding and paywall redesign (2026-12-29)

### Added

- First screen: an endless feed the user stops with one tap.
- Two short stories between questions whose copy follows the user's answers (their app, what they tried before).
- Result as one square per year ahead, and a matching "You can win back" screen based on the user's own goal.
- Plan preview with the goal date, a "Built for you" line and the first three real tasks.
- Hold-to-commit pledge, with a tap alternative and screen-reader support.
- Preview of the real Day 1 reminder before Android's permission prompt.
- Live feedback under the screen-time slider ("That's 42 hours a week").
- Paywall: trial timeline with real dates and the first charge, "Remind me", a personal recap, and the subscription-needed and how-to-cancel line.
- Welcome screen after the first purchase or trial start.
- Two "your plan is ready" reminders for people who finish the quiz but do not start.
- Analytics: `pledge_made`, `trial_reminder_requested`, `welcome_continued`; `exit_offer_viewed` says what triggered it.
- `core`: `story` and `pledge` steps, progress phases, visuals registry, `UnitGrid`, `HoldButton`, `Glow`, `Reveal`. `docs/onboarding.md`.

### Changed

- Sharing the result is a button on the result screen instead of its own step.
- The exit offer also appears after closing the Google Play sheet (still once per session) and is no longer called "one-time".
- The paywall button ignores presses for its first 0.7 seconds, so a double tap cannot buy by accident.

### Fixed

- Measured screen time ("Check my real number") no longer reaches analytics, not even as a range.

## 1.0.0 — M10 Release build (2026-11-27)

### Added

- Production guard in `app.config.ts`: a production build stops with a clear message if the RevenueCat Google Play key or the Firebase file is missing.
- `scripts/check-release-apk.mjs` (and `scripts/apk-report.ts`): checks a built APK for package, version, target API 36, not debuggable, required and forbidden permissions, and 16 KB zip and native-library alignment. Unit-tested.
- `docs/setup/release.md`: step-by-step from Expo login to Play rollout, with the free-plan limits and a troubleshooting table. `store/release-notes/en-US.txt`.
- Tests: production-config guard, EAS profiles (app bundle, remote auto-incrementing version, draft internal submit), version equality, APK report parsing and rules, ELF alignment parsing.

### Added (test build, 2026-12-24)

- `qa` build type and EAS profile: a standalone test APK with a simulated store, the developer tools and a visible "QA build" label. Ignores store keys, is never submitted, cannot be a production build. Tests for the simulated-store switch, the label, the config and the EAS profile.

### Changed

- Version is 1.0.0.
- `eas.json`: EAS Submit creates a **draft** release on the internal track.
- `.gitignore`: keystores, `credentials.json` and service-account keys.
- `RELEASE_CHECKLIST.md` points at the new guide and script.

### Verified

- A local release build with the production configuration succeeds: 40 MB arm64 APK, target SDK 36, min SDK 24, not debuggable, no forbidden permissions, all 31 native libraries 16 KB aligned.

## 0.9.0 — M9 Polish + QA (2026-11-27)

### Added

- Root error screen ("Something went wrong", Try again) shown by Expo Router when a screen throws; the error goes to Crashlytics (if crash data is on).
- Today: an offer to get a reminder before a free trial ends when notifications are off ("Remind me" / "No thanks"). It asks for permission, or opens Android settings when Android will not ask again.
- Entrance animation for Today's cards and a pop for "Task done" (off with reduced motion); haptics on tab changes, switches and the reminder time stepper.
- Developer tools (dev builds): "Send a test error" and "Trigger a test crash" to check Crashlytics.
- `RELEASE_CHECKLIST.md`; `docs/setup/android-qa-test.md` (small phone, large text, TalkBack, offline, interruptions, Crashlytics).
- Tests: accessibility audit of every screen and quiz step (and of the audit itself), contrast of every colour pair for both themes, a smoke matrix over seven app states that scans every tab for "NaN", "undefined", "null" and unfilled placeholders, error screen, safe link opening, resilient storage, the trial-reminder offer.

### Changed

- Links, mail and system settings open through one safe helper: a phone with no email app shows "No email app found" instead of an unhandled error.
- Storage can no longer crash startup: an unopenable database is deleted and recreated (reported), then falls back to memory; key-value storage falls back to memory. Early failures are reported once analytics is ready.
- Release `AndroidManifest` verified in M7 and M8; layout verified at 360 × 640 and 320 × 568 (see PLAN.md).

## 0.8.0 — M8 Legal + store prep (2026-11-27)

### Added

- Privacy Policy and Terms of Use (`legal/*.md`, details in `legal/vars.json`), covering local-only data, Firebase, RevenueCat, Google Play Billing, subscriptions and cancellation, India (DPDP), UK/EU (GDPR), California, Australia and Canada, the Grievance Officer and Kolkata courts. Drafts: have a lawyer review them.
- `npm run build:legal`: generates the in-app documents and the hosted pages in `site/` (`index.html`, `privacy.html`, `terms.html`) from the same Markdown. A strict Markdown subset parser and HTML renderer (`core/legal/markdown`); `npm test` fails if the generated files are stale.
- Settings → Privacy: "Share usage and crash data" switch. Firebase Analytics and Crashlytics now start switched off and are switched on at launch from the user's choice, which defaults to off in the EU/EEA, UK and Switzerland (by device region) and on elsewhere. "Delete all my data" resets it.
- Store preparation in `store/`: listing draft, Play Data safety draft answers, Play Console checklist (declarations, app-access text, Usage-access justification, health-declaration note), 512 px icon. `docs/setup/legal-and-store.md`.
- Tests: Markdown parser and HTML renderer (incl. escaping and link rules), legal screen, legal documents (publisher details, required topics, wording, links, claims that match the app), listing limits, analytics consent, region defaults, privacy-relevant build configuration.

### Changed

- Legal screen shows bold text, bullet lists, tappable links and the last-updated date.
- `firebase.json`: analytics and crash collection off by default; advertising ID, Android ID and ad personalisation off.
- The `AD_ID` and `ACCESS_ADSERVICES_*` permissions are removed from the manifest (the app shows no ads).

## 0.7.0 — M7 Notifications + settings (2026-11-27)

### Added

- Reminders (local notifications, no server): a daily task reminder ("Day N: task title") and an evening check-in, at most two a day, scheduled for the next 7 days and topped up whenever the app opens or anything changes. Today's reminders disappear once they have no point. Times are the phone's local wall-clock time and survive clock changes.
- Free-trial reminder: one notification 24 hours before a trial ends (not if the user already cancelled), on its own "Subscription reminders" channel, shown even while the app is open.
- Settings tab: reminders on/off and times, automatic screen-time tracking status, subscription status, manage subscription (Google Play), restore purchases, reset plan, privacy policy, terms, contact, app version, delete all data. Reset and delete ask for confirmation; delete removes everything on the phone, resets analytics and returns to onboarding, and never touches the subscription.
- `core/notifications` (client over `expo-notifications`, `reconcileReminders` diffing, foreground policy), `core/time/clock` (times of day), `TimeStepper` UI control.
- Notification setup in `app.config.ts`: `expo-notifications` plugin with a monochrome icon and the brand accent colour; `SCHEDULE_EXACT_ALARM` and `USE_EXACT_ALARM` blocked (reminders use inexact delivery).
- Analytics: `reminders_changed`, `reminder_time_changed`, `manage_subscription_tapped`, `plan_reset`, `data_deleted`; `notification_permission` now carries `source` (`onboarding` or `settings`).
- `KeyValueStore.clear()`; `docs/setup/android-notifications-test.md`.
- Tests: reminder planner (limits, skips, trial rules), scheduler diffing, service (permissions, serialisation, errors), sync hook (including a no-loop regression), Settings screen, time stepper, delete-all order and failure, clock helpers, config checks; planner run in four time zones.

### Changed

- Android notification channels: `default` is now "Daily reminders"; `subscription` is new.

## 0.6.0 — M6 Android screen time (2026-11-27)

### Added

- `modules/usage-stats`: local Kotlin Expo module over `UsageStatsManager` (Android only). Foreground time per local day from usage events, day boundaries supplied by the app (daylight-saving safe), launcher / QuitScroll / System UI left out of the total, per-app time for the picked apps. Pure aggregation with 15 JVM unit tests.
- Permission flow: our explainer (what is read, stays on the phone) → Android's "Usage access" list → back in the app; waiting and "still off" states; "Not now" and the Android back button fall back to the manual check-in. Re-checks on returning to the app. `usage_access_granted` / `usage_access_denied` (source `onboarding` or `settings`).
- "Check my real number" in the quiz now measures the last 7 full days and fills the slider (rounded to half an hour); it needs at least 2 days of history and otherwise keeps the estimate and says why.
- Today: real screen time replaces the manual check-in once tracked ("Tracked automatically"); a card offers to turn tracking on. Progress: time per picked app over the last 7 days.
- Sync: last 7 days on launch and on return, today every minute while open; tracked rows beat manual ones, and an empty reading never overwrites a check-in.
- `<queries>` for the five quiz apps only (no `QUERY_ALL_PACKAGES`); a test keeps the manifest and `product/config/usage.ts` identical. No new permission other than `PACKAGE_USAGE_STATS`.

### Changed

- `README`: Android SDK needed for local native builds.
- Screen-time numbers are never sent to analytics (unchanged rule; the new events carry only `source`).

## 0.5.0 — M5 Core app (2026-11-27)

### Added

- App after the paywall: tabs for **Today**, **Plan** and **Progress**.
  - Today: day N of 30, phone score ring (live from today's screen time against the day's target), today's task with "Mark as done", streak, minutes saved, hours won, milestone card at day 7 / 14 / 30 (opens the share screen, goes away once shared or dismissed), a prompt to log a missed yesterday, a completed state after day 30. "I want to scroll" is pinned at the bottom.
  - Plan: all 30 days with done / today / missed / locked.
  - Progress: hours won back, current and longest streak, urges resisted, tasks done, a 7-day bar chart against your usual day and today's target.
- Urge exercise (`/urge`): 60 seconds of paced breathing with a redirect idea; finishing logs an urge resisted, stopping early (button or Android back) logs one that was not. Uses real time, so backgrounding the app does not stretch it. Reduced-motion setting respected.
- Manual screen-time check-in (`/checkin`): today or yesterday, replaces the earlier number.
- Local database: versioned migrations and a small synchronous `SqlDb` layer (`core/storage`); tables `task_completions`, `urges`, `usage_daily` (manual and tracked totals side by side). The 30-day plan is stored as a snapshot when it starts.
- `core/time`: calendar-date helpers (daylight-saving safe) and `useLocalDate`, which rolls over at local midnight and on returning to the app.
- Reusable `Slider`, `ScoreRing` and `BarChart` in `core`.
- Dev-only tools on Today: next day, reset clock, milestone previews, lock.
- Tests: phone score, streaks, hours won, week series, plan state and day statuses, milestones, breathing phases, the Today model; SQL against real SQLite (Node's built-in); every screen; the router (tabs, urge, check-in, milestone); date and streak logic run in four time zones with `npm run test:tz` (included in `npm run check`).

### Changed

- The onboarding slider now uses the shared `Slider`.
- `haptics` never throws, whatever the native side returns.
- `jest` now ignores `*.tz.test.ts` in the normal run; `scripts/test-tz.mjs` runs them once per zone (Node reads `TZ` at process start).

## 0.4.0 — M4 Paywall (2026-11-27)

### Added

- `core/paywall`: custom hard paywall driven by RevenueCat offerings. Weekly + annual plans with store-formatted prices, the saving computed from live prices, the free-trial length read from the store (Google Play offer eligibility is respected: no free phase, no trial UI), a trial timeline built from the real trial length, restore, terms and privacy links, and a price / billing period / renewal disclosure under the button. No close button.
- Exit offer: the first back press shows one discounted plan from the `exit_offer` offering (regular price crossed out, saving computed), once per session; "No thanks" returns to the paywall and the app stays locked.
- Remote configuration through the offering's metadata (`default_plan`, `variant`, `headline`, `benefits`, `social_proof`, `cta_trial`, `cta_no_trial`); every remote string passes the same copy lint as bundled copy.
- Purchase lifecycle: cancelled, pending (Google Play delayed payments), already owned (automatic restore), network, store, not allowed, unavailable, and "paid but entitlement missing". Restore with clear outcomes.
- Analytics: `paywall_viewed`, `plan_selected`, `trial_started`, `purchase_completed`, `purchase_failed`, `exit_offer_viewed`, `exit_offer_converted`, `restore_tapped`.
- `core/entitlement`: RevenueCat-backed source (cached offline, re-checked on foreground and on live updates), pure customer-info mapping to `active / trial / grace / billing_issue / expired / none`, and Google Play's renewal-gap handling. New `unverified` status when the store cannot be reached and nothing is cached.
- Gate: routes onboarding → paywall → app; new "can't check your subscription" screen (Retry, Restore); grace-period banner in the app with a link to Google Play.
- Terms and privacy pages at `/legal/terms` and `/legal/privacy` (placeholder text until M8), reachable from the paywall.
- Build config: `REVENUECAT_ANDROID_API_KEY` / `REVENUECAT_TEST_STORE_KEY` via EAS environment variables; the Test Store key is used only in development builds; each `eas.json` profile selects its environment.
- `docs/setup/play-and-revenuecat.md`: step-by-step Play Console + RevenueCat + EAS setup and a device test checklist.
- Dev builds without a key use an in-memory fake store with sample plans (never in release builds).
- Tests: customer-info mapping, renewal gap, entitlement source (offline, retry, live updates, foreground), error classification checked against the SDK's own enum, offering mapping, metadata parsing, pricing, RevenueCat client, the paywall hook (every outcome and analytics event, exit offer, back handling), the paywall screen (plans, trial and no-trial, errors, billing banner, exit offer, no close button), and the router (paywall, verify screen, legal pages, gate).

### Changed

- `resolveGate`: onboarding never waits on the store; after onboarding an unknown entitlement shows a spinner (no paywall flash) and an unverifiable one shows the reconnect screen.
- Cancelled purchases are reported as `purchase_failed {reason: "cancelled"}`.
- `Button` gained a `loading` state; `StepLayout`, `LoadingScreen` added.

## 0.3.0 — M3 Share cards (2026-11-27)

### Added

- `core/share`: reusable share-card engine. Branded frame (dark gradient, accent glow, vector Q logo, footer), `CardText` that scales with the card and ignores the system font scale, a preview panel (sized to the space available, Story / Square toggle, Share button, error and "unavailable" messages) and the capture + share pipeline.
- Capture: renders a separate full-size copy of the card off-screen and exports a PNG at exactly 1080 px wide (`captureRef` sizes are logical pixels, so the target is divided by `PixelRatio`). The Share button stays disabled until that copy has been laid out. Temp files are deleted at the next capture or 2 minutes after the share sheet opens.
- Result card ("At this rate, I'll spend 12.6 years of my remaining life on my phone", days per year, an "estimate" line, call to action) and milestone cards for day 7 / 14 / 30 ("I won back 21 hours this month", optional streak), each in story (9:16) and square formats.
- Onboarding step 13, "Share your number" (the quiz is now 15 steps); sharing is optional.
- Milestone share route `(app)/milestone/[day]?hours=…&streak=…` (parameters validated; behind the paywall gate). Dev builds get preview buttons on the Today placeholder; Today (M5) will open it with real numbers.
- Analytics: `result_shared {format}` and `milestone_shared {milestone, format}` (they fire when the share sheet opens: Android does not report the chosen app or completion).
- `brand.storeUrl` (empty until the Play listing exists) is appended to card footers when set.
- Tests: size and scaling maths, capture options and cleanup, the panel's ready/disabled/error/unavailable states and format switching, both cards, both share screens, parameter validation, and the milestone route through the real router.

### Changed

- `StepLayout` takes `scroll={false}` for steps that size themselves to the space available.
- Jest mocks for `react-native-view-shot` and `expo-sharing`.

## 0.2.0 — M2 Onboarding quiz (2026-11-27)

### Added

- Config-driven quiz (`product/config/quiz.ts`): 14 steps from the hook to the notification explainer, with ordered `flows` so steps can be reordered or A/B tested by editing config. Variant assignment is sticky (SQLite key-value store) and sent as the `onboarding_variant` user property.
- `core/onboarding` engine and screens: info, single-select (auto-advances), multi-select, 1–12+ hour slider (drag + screen-reader increment/decrement), 5-point scale, analysing screen (4 s, ticking checklist), notification explainer, custom-step registry. Progress bar, fade/slide transitions (Reanimated), haptics, Android back button, resume after the app is killed.
- Under-18 gate: choosing "Under 18" shows a message and wipes all stored answers; no analytics event is sent for it.
- Shock result: `years_on_phone = daily_hours × remaining_years / 24` as a pure function with constants in `product/config/calc.ts` (life expectancy 80, age midpoints, minimum remaining years). Also days per year and a per-year goal equivalent ("enough time every year to …"). Count-up reveal honours the system reduce-motion setting.
- Plan preview: "Your 30-day plan to win back X hours a week", first three tasks, projected falling line chart (`core/charts`, `react-native-svg`).
- 30-day plan content and deterministic personaliser (pulled forward from M5), plus target logic: day-30 target by commitment (casual 25%, serious 40%, all-in 55%).
- Notification permission flow (creates the Android channel first so the Android 13+ prompt appears).
- Onboarding state persisted locally (`core/onboarding/state.ts`); the gate reads it, so finishing the quiz lands on the paywall route.
- Analytics: `notification_permission` event. Slider answers are reported as 3-hour ranges and the result as a 2-year bucket; exact screen time and the exact years figure are never sent.
- Tests: calc/targets/plan/answers, quiz config integrity (ids match typed lists, validator, copy lint over all quiz and plan copy), engine, state, chart path, every step type, and a full hook-to-completion run.

### Changed

- Jest uses Reanimated's resolver, and global mocks for haptics, notifications and the SQLite key-value store.
- Added `expo-asset` (required peer of `expo-font` and `expo-sqlite`; it was only nested inside `expo`).

## 0.1.0 — M1 Foundation (2026-11-27)


### Added

- Expo SDK 58 / React Native 0.88 / TypeScript project with Expo Router and `expo-dev-client`; package `com.uppercrustlabs.quitscroll`.
- Folder structure: `src/app` (routes), `src/core` (reusable template), `src/product` (QuitScroll-specific).
- `core/theme`: single token file (dark theme, one accent, big-number type scale, Manrope), `ThemeProvider`, `ThemeOverrides` extension point. `core/ui`: `Screen`, `Text`, `Button`.
- Navigation: `(onboarding)`, `(paywall)`, `(app)` route groups guarded with `Stack.Protected`; one `resolveGate()` rule; `useEntitlement()` hook backed by a dev-only stub until M4.
- `core/analytics`: typed `track()` over a swappable provider interface (Firebase, console, no-op), param sanitising to Firebase limits, crash reporter interface, consent/reset hooks. Product events added by type augmentation. Firebase is wired in only when a `google-services.json` exists at build time.
- `core/config`: config-driven onboarding types (step definitions + ordered flows + platform filters), validator, sticky experiment provider, runtime config reader, copy-lint (banned medical/diagnostic terms).
- Tooling: ESLint (with a rule blocking `core → product|app` imports), Prettier, Jest + React Native Testing Library, `npm run check`.
- `eas.json` profiles (development / preview / production); placeholder app icons.
- Native modules from the brief installed now so one dev build covers M2–M5: `expo-sqlite`, `expo-notifications`, `react-native-view-shot`, `lottie-react-native`, `react-native-purchases`, Firebase (app, analytics, crashlytics). Approved extras: `expo-sharing`, `react-native-svg`, `expo-haptics`, `expo-localization`, `expo-build-properties`, `expo-web-browser`, `expo-application`, `@expo-google-fonts/manrope`.

### Decisions applied

- `android.allowBackup=false`; predictive back disabled (paywall exit-offer needs back handling); `SYSTEM_ALERT_WINDOW` and legacy storage permissions blocked.
- Web target dropped (Android first, iOS later). React Compiler experiment left off to avoid surprises with Reanimated.
- `react-dom` is pinned (19.3.0) only because `expo-router` declares it as a peer; it is not used on device.
