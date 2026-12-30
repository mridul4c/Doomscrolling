# Play Console checklist for QuitScroll

Everything to fill in before the first review, in a sensible order. Product setup (subscriptions, RevenueCat, licence testers) is in `docs/setup/play-and-revenuecat.md`; the legal pages are in `docs/setup/legal-and-store.md`. Google changes Play Console often, so treat menu names as approximate.

## 1. Before you start

- [ ] Developer account is registered to **Uppercrust Tradecom LLP** (an organisation account, which needs a D-U-N-S number) and verified. If the account is a *personal* one, Google currently requires a closed test with at least 12 testers for 14 days before production: check Play's current rules.
- [ ] Merchant (payments) profile is set up, so subscriptions can be sold.
- [ ] Legal pages are hosted at a public URL (privacy policy at minimum) and the lawyer has reviewed them.

## 2. App content (Policy and programs → App content)

Use `store/data-safety.md` for the answers.

- [ ] **Privacy policy:** the hosted URL.
- [ ] **Ads:** No.
- [ ] **App access:** restricted. Paste the instructions below.
- [ ] **Content rating:** IARC questionnaire.
- [ ] **Target audience:** 18 and over.
- [ ] **Data safety:** from the draft.
- [ ] **Advertising ID:** No.
- [ ] **Government, financial features, news, COVID-19:** No.
- [ ] **Health apps declaration:** see section 5.

### App access instructions (paste into the form)

> QuitScroll has no accounts or sign-in. After a short onboarding quiz, the app asks for a subscription (Google Play Billing) before the main screens unlock. To review the full app: complete the quiz (any answers), then on the subscription screen choose a plan and tap "Start my 3-day free trial" (or "Start my plan"). The app is in internal/closed testing with licence-tester accounts, which complete the purchase without being charged. Usage access (Settings → Usage access) is optional: tap "Not now" in the explainer to skip it, or follow the on-screen steps to try it.

*Risk:* reviewers who cannot complete a purchase may reject the app as inaccessible. If that happens, reply with a screen recording of the flow, or add the reviewer's Google account as a licence tester.

## 3. Permissions

The merged release manifest requests only: `PACKAGE_USAGE_STATS`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE`, `WAKE_LOCK`, `INTERNET`, `ACCESS_NETWORK_STATE`, `com.android.vending.BILLING`, plus launcher-badge and Google Play services permissions added by libraries. It has **no** `QUERY_ALL_PACKAGES`, exact-alarm, accessibility, overlay, storage or advertising-ID permissions.

**Usage access (`PACKAGE_USAGE_STATS`).** Play may ask you to justify it (a declaration form and/or a video). Prepare:

- *Core purpose:* "QuitScroll shows people how much time they spend in social and video apps so they can build a habit of scrolling less. Usage access is needed to read how long apps were in the foreground. The data is used only on the device to show the user's own screen time and progress. It is never sent to our servers or any third party."
- *Prominent disclosure:* the in-app explainer shown before Android's Usage access screen (title "See your real screen time"; says what is read and that it stays on the phone; separate "Open settings" and "Not now" buttons).
- *Video (about 30 seconds):* quiz → "Check my real number" → explainer → Android's Usage access list → switch on → back in the app with the measured number.
- The permission is optional: without it the app works with manual daily check-ins.

## 4. Store listing and release

- [ ] Main store listing from `store/listing.md`: title, short and full description, icon, feature graphic, 8 screenshots with alt text.
- [ ] Contact email: contact@uppercrustlabs.com.
- [ ] Subscriptions and base plans created and active (see the setup doc) and linked to the RevenueCat offering.
- [ ] Upload the signed bundle to **Internal testing** first (M10), add licence testers, run the device test scripts in `docs/setup/`.
- [ ] Pre-launch report (automatic crawl) reviewed for crashes.
- [ ] Production release with staged rollout (for example 20%).

## 5. Health apps declaration: decide with the form open

Every developer must complete it, even with no health features. Google's page lists feature groups such as activity and fitness, nutrition and weight, sleep and stress management. QuitScroll is a habit and focus tool and makes no health claims, so the intended answer is **no health features**. One thing to judge yourself: the 60-second paced-breathing "urge" exercise. It is framed as a pause before scrolling, not as stress or anxiety relief, and the copy never says otherwise. If, reading the form's own definitions, you think it counts as a stress-management feature, declare it and use the category and wording the form gives. Do not change the app's copy to fit an answer; answer to match the app.

## 6. After launch

- [ ] Add the Play listing URL to `brand.storeUrl` (shown on share cards) and rebuild.
- [ ] If analytics, SDKs or permissions change: update `legal/privacy.md` (then `npm run build:legal`), `store/data-safety.md` and the Play form together.
