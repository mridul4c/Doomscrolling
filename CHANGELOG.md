# Changelog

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
