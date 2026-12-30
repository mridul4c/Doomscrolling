# Legal pages and store prep: what you need to do

## 1. Get the legal documents reviewed

`legal/privacy.md` and `legal/terms.md` are drafts written from your brief and from the publishers' own disclosures (Google Firebase, RevenueCat, Google Play). They are **not legal advice**. Before release, have a lawyer who knows Indian consumer and data-protection law check them. Questions worth asking:

- Is the **DPDP Act** wording right (data fiduciary, consent, rights, nominee, Grievance Officer and the 7-day acknowledgement / 30-day resolution promise)?
- **EU/UK:** is switching usage and crash data **off by default** in the EU/EEA, UK and Switzerland, with a Settings toggle, enough, or do you want an opt-in prompt? (The region list is in `src/product/config/privacy.ts`.)
- Do the **Kolkata-courts** clause and the consumer-law carve-out work for customers in Australia, the UK, the EU and Canada?
- Is the **refund-on-termination** promise in Terms §8 something you want to make?
- Quiz answers such as "how you feel after scrolling" are sent to analytics in coarse form. Keep, or drop them from analytics?
- Is the retention wording right (Google data "no longer than 14 months"; set the retention period in Firebase/Google Analytics settings to match)?

## 2. Change a document

1. Edit `legal/privacy.md` or `legal/terms.md` (or the details in `legal/vars.json`: publisher, address, email, officer, date).
2. Run `npm run build:legal`. This rewrites the in-app text (`src/product/legal/generated.ts`) and the web pages (`site/`).
3. Commit all of it. `npm test` fails if the generated files are out of date.

Only a small Markdown subset is allowed (`## headings`, paragraphs, `- ` lists, `**bold**`, links to `https:` or `mailto:`); the build stops with a line number if something else is used.

## 3. Host the pages (Play needs a public privacy-policy URL)

`site/` holds three static files: `index.html`, `privacy.html`, `terms.html`. They need no server code. Pick one:

- **Your own website (recommended):** upload the three files to a folder on uppercrustlabs.com, for example `https://uppercrustlabs.com/quitscroll/privacy.html`. The URL stays under your control.
- **GitHub Pages:** works if this repository is public (or your GitHub plan supports Pages on private repositories). Copy `site/` to a `docs/` folder or publish it from a branch, then turn on Pages in the repository settings. The URL looks like `https://<user>.github.io/<repo>/privacy.html`.
- **Firebase Hosting (free tier):** `firebase init hosting`, set the public directory to `site`, `firebase deploy`. You already have a Firebase project.

Then tell me the final URLs and I will put them in the Play listing notes. Check the privacy page opens without signing in and without a redirect to a login.

## 4. Play Console

Follow `store/play-console-checklist.md`. The answers for the Data safety form are in `store/data-safety.md`, and the listing text, screenshot plan and graphics list are in `store/listing.md`.

## 5. What you need to supply

- A check of the **8 screenshots** in `store/graphics/screenshots/` against the app on a phone. They are drawn from the app's code in a browser; retake any that differ.
- A final **app icon** and **notification icon** (a white-on-transparent glyph), if you want something other than the placeholders.
- The decisions in the lawyer list above.
- In the Firebase console: set the Google Analytics **data retention** to 14 months or shorter (Admin → Data collection and modification → Data retention), and leave Google signals and ad personalisation **off**.
