# Changelog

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
