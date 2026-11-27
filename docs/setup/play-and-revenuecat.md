# Google Play + RevenueCat setup (M4)

Menu names in Play Console and the RevenueCat dashboard change from time to time. If a label below does not match, the linked docs are the source of truth. What the app expects is fixed and listed first.

## What the app expects

| Thing | Value | Where it is set |
|-------|-------|-----------------|
| Android package | `com.uppercrustlabs.quitscroll` | `app.config.ts` (final) |
| Entitlement id | `pro` | `src/product/config/purchases.ts` |
| Main offering | the one marked **Current** in RevenueCat (name it `default`) | RevenueCat |
| Main packages | **Weekly** (`$rc_weekly`) and **Annual** (`$rc_annual`) | RevenueCat |
| Exit-offer offering | `exit_offer`, with one **Annual** package holding the discounted product | RevenueCat + `purchases.ts` |
| Trial | 3-day free trial offer on the weekly product | Play Console |
| Prices | set in Play Console / the store (never in code) | Play Console |
| Keys | `REVENUECAT_ANDROID_API_KEY` (Google Play public key) and `REVENUECAT_TEST_STORE_KEY` | EAS environment variables |

Which plan is preselected, the headline, benefits, social-proof line and button labels can be changed without a release through the offering's **metadata** JSON in RevenueCat, e.g. `{"default_plan": "annual", "variant": "annual_first"}`. Supported keys: `default_plan`, `variant`, `headline`, `benefits` (list), `social_proof`, `cta_trial`, `cta_no_trial`. Text that breaks the no-medical-claims rule is ignored.

## 0. Start here, no Play account needed: RevenueCat Test Store

1. Create a RevenueCat project at revenuecat.com. A **Test Store** is created with sample products. Docs: <https://www.revenuecat.com/docs/test-and-launch/sandbox/test-store>
2. In **Product catalog → Entitlements** create `pro`.
3. In **Products**, create two Test Store products (weekly, annual) and one cheaper annual for the exit offer. Attach all three to `pro`. Test Store products cannot be edited later; create a new one to change a price.
4. In **Offerings** create `default` (make it **Current**) with packages Weekly → weekly product and Annual → annual product. Create `exit_offer` with one Annual package → the cheaper annual product.
5. Copy the **Test Store API key** and add it as an EAS variable for development builds only:
   `npx eas-cli@latest env:set --name REVENUECAT_TEST_STORE_KEY --value <key> --environment development --visibility sensitive`
   (or add it on expo.dev → project → Environment variables).
6. `npx eas-cli@latest build --profile development --platform android`, install, run the quiz. The paywall loads your Test Store plans; a purchase shows a RevenueCat dialog with Success / Failure / Cancel buttons.

**Never put the Test Store key in preview or production.** RevenueCat deliberately crashes any release build (Play internal testing included) that carries it. The app config ignores it outside development builds.

## 1. Play Console

1. **Account.** Use an organisation developer account (needs a D-U-N-S number) so the closed-testing requirement for new personal accounts does not apply. Set up the **payments profile** (merchant account); paid products need it.
2. **Create the app** (name QuitScroll, free, app, English). Declare it as not for children. Category: Productivity or Lifestyle (see PLAN.md §M8).
3. **First build.** Billing only works for an app installed from a Play testing track, signed with Play's key. Build the AAB (`npx eas-cli@latest build --profile production --platform android`; it needs `REVENUECAT_ANDROID_API_KEY` and your Firebase file in the `production` environment first, see §3) and upload it to **Testing → Internal testing**. EAS manages the upload key; enable Play App Signing when asked.
4. **Subscriptions** (Monetize with Play → Products → Subscriptions). Create three. For each add a **base plan**: auto-renewing, then activate it.
   - `quitscroll_weekly`: base plan `weekly`, billing period 1 week. Add an **offer** to the base plan: free trial, 3 days, eligibility "new customer acquisition" (never subscribed to this product). Activate.
   - `quitscroll_annual`: base plan `annual`, billing period 1 year.
   - `quitscroll_annual_exit`: base plan `annual`, 1 year, at your discounted price. A separate product keeps this price off the normal paywall.
5. **Prices.** Set regional prices (India has its own price points; Play can convert from a base price). Prices live only here.
6. **Grace period and account hold.** Turn both on for each base plan (look under the base plan's billing/renewal or recovery settings, or Monetize → Subscription settings). The app keeps access during grace and shows an "update payment method" banner.
7. **License testers.** Setup → License testing: add the Gmail accounts you will test with. Add the same accounts as testers on the internal-testing track and open its opt-in link.

## 2. RevenueCat connected to Play

1. In Play Console, create a **service account** for RevenueCat: Google Cloud console → IAM → service accounts → create → download the JSON key; then Play Console → Users and permissions → invite the service account with *View app information*, *View financial data* and *Manage orders and subscriptions* on the app. RevenueCat walks you through it: <https://www.revenuecat.com/docs/creating-play-service-credentials>. Credentials can take many hours to start working.
2. RevenueCat → Project settings → **Apps → Add app → Play Store**: package `com.uppercrustlabs.quitscroll`, upload the JSON key. Follow its prompts to enable real-time developer notifications.
3. **Products**: import the three Play subscriptions (RevenueCat names them `subscriptionId:basePlanId`). Attach all three to entitlement `pro`.
4. **Offerings**: the same structure as in §0, now pointing at the Play products. Keep `default` Current.
5. Optional: set `default_plan` etc. in the offering's metadata (see the table above).
6. Copy the **Google Play public SDK key** (Project settings → API keys; it starts with `goog_`).

## 3. EAS environment variables

| Name | Value | Environments |
|------|-------|--------------|
| `REVENUECAT_ANDROID_API_KEY` | Google Play public key | `preview`, `production` (and `development` to test real Play billing from a dev build) |
| `REVENUECAT_TEST_STORE_KEY` | Test Store key | `development` only |
| `GOOGLE_SERVICES_JSON` | file-type variable with `google-services.json` | all |

```sh
npx eas-cli@latest env:set --name REVENUECAT_ANDROID_API_KEY --value goog_xxx --environment production --visibility sensitive
npx eas-cli@latest env:set --name REVENUECAT_ANDROID_API_KEY --value goog_xxx --environment preview --visibility sensitive
```

Public SDK keys are designed to ship inside the app, but keeping them out of git avoids mixing environments. Each build profile in `eas.json` selects its environment.

## 4. Test checklist (Play internal testing, license testers)

Test subscriptions renew on a compressed clock (a week renews in about 5 minutes; a 3-day trial lasts a few minutes), so you can watch the whole lifecycle.

- [ ] New user: quiz → paywall shows weekly (trial badge) and yearly with a saving badge; prices in your currency.
- [ ] Start the free trial: app unlocks; Play shows the trial.
- [ ] Wait out the trial: it converts (or cancel it in Play first); an expired, unconverted trial sends you back to the paywall.
- [ ] Press back on the paywall: the exit offer appears once; "No thanks" returns to the paywall; the app stays locked.
- [ ] Buy through the exit offer.
- [ ] Reinstall (or clear data) then tap **Restore purchases**.
- [ ] Cancel the purchase sheet: no error banner.
- [ ] Use a Play test payment method that approves slowly: the paywall shows "payment pending" and unlocks when it completes.
- [ ] Use a test payment method that declines: entering grace shows the banner in the app; the app keeps working.
- [ ] Airplane mode on a fresh install after subscribing: you see "We can't check your subscription"; reconnect and Retry works.

Tell me what you see (screenshots help) and I will fix anything that behaves differently from this list.
