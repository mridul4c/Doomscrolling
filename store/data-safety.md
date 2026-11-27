# Google Play Data safety form: draft answers

Draft for Play Console → Policy and programs → App content → Data safety. **Verify each answer against the form as Play shows it today**: Google changes its wording, and you are the one who certifies it. Sources used: Google's help page for the form, Firebase's and Google Analytics' own disclosure pages, and RevenueCat's privacy policy and DPA. Neither Firebase nor RevenueCat gives ready-made Play answers, so the mapping below is my reading, marked where I am less sure.

## What the app actually does with data

| Data | Where it goes |
|---|---|
| Quiz answers, plan, task completions, urges, check-ins, reminder settings | Stays on the phone only |
| Per-app and total screen time (Usage access) | Stays on the phone only. Never in analytics |
| Usage events and quiz answers in coarse form | Google Analytics for Firebase (opt-out in Settings; off by default in the EU/EEA, UK and Switzerland) |
| Crash reports | Firebase Crashlytics (same switch) |
| Subscription status, random app user ID, purchase details | RevenueCat (service provider) with Google Play Billing |
| Advertising ID, Android ID | Not collected (switched off in `firebase.json`; `AD_ID` permission removed from the manifest) |

Google's rule: data that is only processed on the device and never leaves it does **not** have to be declared as collected. So the on-device rows above are not declared. Data sent to a service provider that processes it on your behalf is "collected" but not "shared".

## Section 1: overview questions

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** |
| Is all of the user data collected by your app encrypted in transit? | **Yes** (Firebase and RevenueCat use TLS) |
| Do you provide a way for users to request that their data is deleted? | **Yes**: in-app Settings → Delete all my data (on-device data and analytics identifier), plus email to contact@uppercrustlabs.com. Add the privacy policy URL if the form asks for a link. We have no accounts |

## Section 2: data types

Only the types below are ticked. Everything not listed is **No**.

| Play category → type | Collected | Shared | Optional | Purpose | Why / source |
|---|---|---|---|---|---|
| App activity → App interactions | Yes | No | Yes | Analytics | Screens and steps viewed, tasks completed, urges logged, paywall and purchase events |
| App activity → Other actions | Yes | No | Yes | Analytics | Quiz answers in coarse form (dialog choices) |
| App info and performance → Crash logs | Yes | No | Yes | Analytics | Crashlytics |
| App info and performance → Diagnostics | Yes | No | Yes | Analytics | Crashlytics device details at the time of a crash |
| Device or other IDs → Device or other IDs | Yes | No | No for the RevenueCat ID, yes for analytics | Analytics, App functionality | Firebase app-instance ID and Crashlytics installation ID (analytics); RevenueCat random app user ID (subscriptions) |
| Financial info → Purchase history | Yes | No | No | App functionality | RevenueCat subscription and purchase records |
| Location → Approximate location | Yes | No | Yes | Analytics | Google Analytics derives a coarse location from the masked IP address. *Less sure: tick it unless Google's current guidance says otherwise* |
| Personal info → Other info | Yes | No | Yes | Analytics | Age range from the quiz, sent as a coarse answer. *Less sure: Play has no "age" type; this is the closest* |

Notes:

- **"Shared" = No** relies on Google's rule that handing data to a service provider acting on your behalf is not sharing. Firebase and RevenueCat are used only for our own analytics, crash reporting and subscriptions, and advertising features are off. If the form's wording makes you doubt this, ask Play support or your lawyer before ticking Yes.
- **Optional = Yes** for analytics because users can switch it off in Settings → Privacy. Do not tick "optional" for anything the app needs to run (purchase records, RevenueCat ID).
- **Ephemeral processing:** No for all of these.
- **Not ticked on purpose:** Name, Email, Address, Phone, User IDs (we have no accounts), Contacts, Calendar, Photos and videos, Audio, Files, SMS, Health info, Fitness info, Precise location, Web browsing, Installed apps. Usage access and the picked apps' usage are read on the device only.
- **Health info:** the quiz asks how scrolling makes you feel and your past attempts. These are goal and habit answers, not health information, but they are sent in coarse form as quiz answers. If you or a lawyer prefer a stricter line, remove those two steps from analytics (`answerForAnalytics` in `core/onboarding`) and the policy wording that mentions them, then rebuild the legal files.

## Section 3: security practices

- Data is encrypted in transit: **Yes**.
- You can request that data is deleted: **Yes** (see above).
- Committed to follow the Play Families Policy: **Not applicable** (adults only, 18+).
- Independent security review: **No**.

## Other App content declarations (same Play Console section)

| Declaration | Answer |
|---|---|
| Privacy policy | Hosted `privacy.html` URL |
| Ads | **No**, the app contains no ads |
| App access | **Restricted**: a subscription is required. See "App access instructions" in `store/play-console-checklist.md` |
| Content rating | Complete the IARC questionnaire: no violence, sexual content, bad language, drugs, gambling or user-to-user interaction; the app offers in-app subscriptions. Expected: lowest rating. Answer honestly; the result is not guaranteed |
| Target audience | **18 and over** only. The app is not designed for children |
| News app | No |
| COVID-19 contact tracing / status | No |
| Government app | No |
| Financial features | No |
| Health apps declaration | Required of every developer. See the note in the checklist: recommended answer is "no health features", but read the form's feature list yourself |
| Advertising ID | **No**: the app does not use it (no `AD_ID` permission) |
| Data deletion for accounts | Not applicable: no accounts |

## Keep in step

If the analytics events, SDKs or permissions change, this form, `legal/privacy.md` and the Play listing must change with them. Tests in `src/__tests__/privacy-config.test.ts` and `src/product/legal/legal.test.ts` guard the main facts (no advertising ID, collection off by default, no cloud backup, what the policy says about Settings).
