# Onboarding and paywall: how it works and why

From first open to trial start: 18 short screens (9 questions), then the paywall, then a welcome screen. Everything is config: copy and order in `src/product/config/quiz.ts`, `onboardingCopy.ts`, `resultCopy.ts`, `paywallCopy.ts`, `welcomeCopy.ts`.

## The flow

| # | Screen | What it does for the user | Principle |
|---|---|---|---|
| 1 | **Stop the scroll**: an endless feed that halts on one tap | Feels the product idea in a second | Pattern interrupt, tiny first yes, question count named up front |
| 2–5 | Age, hours, apps, when | Easy facts first; the slider answers back ("That's 42 hours a week") | Low effort first, instant feedback, three-part progress bar |
| 6 | **"It's not you. It's the feed."** (names their app) | Takes the blame away before asking how scrolling feels | Empathy, reframing |
| 7–8 | How it feels, past attempts | The problem in their own words | Self-persuasion |
| 9 | **What is different here** (changes with their past attempts) | Answers "I've tried this before" | Objection handling |
| 10–12 | Time back, goal, how serious | What they want instead | Desire, not only pain |
| 13 | Building your plan (3.6 s) | A beat before the reveal; each line is something the app really does | Anticipation |
| 14 | **The cost**: one square per year ahead, red ones go to the phone | A number they can see | Loss aversion, made concrete |
| 15 | **The win**: same squares, their goal applied, years turn green | Relief straight after the shock | Loss then gain |
| 16 | **Their plan**: goal, date, real first three days | Something that is already theirs | Goal date, ownership |
| 17 | **Hold to commit** | A deliberate promise (tapping works too) | Commitment and consistency |
| 18 | **Reminder preview** with their real Day 1 task | Sees what they are agreeing to before Android asks | Priming |
| – | **Paywall** | See below | |
| – | **Welcome**: trial end date, today's task | A first win in the first minute | Fights day-one cancellations |

Sharing the result moved from its own step to a quiet button on the result screen, so nothing sits between the cost and the win.

## The paywall

- **Trial timeline with real dates:** today, the reminder, the first charge and its amount.
- **"Remind me"** on the timeline turns notifications on. The paywall promises a reminder only when one can really be sent.
- **Under the button, in full-strength text:** "Free until Fri, 1 Jan, then ₹149.00 per week."
- **Personal recap:** their hours, goal and date.
- **Backing out, or closing the Google Play sheet,** shows the exit offer once per session. It no longer claims to be "one-time", because it is not.
- **People who stop at the paywall** (and allowed notifications) get two reminders that their plan is ready: the next evening and two days later. No discount, no pressure, then nothing.

## Rules it follows

Google Play lists these as violations, so each has a test:

- Repeated taps in the same spot that end in an accidental purchase. The paywall button ignores presses for its first 0.7 seconds.
- Not saying that a subscription is needed, that it renews, what it costs after the trial, or how to cancel.
- A trial price that is hard to read, or a yearly plan shown mainly by its weekly price.

**Left out on purpose:** countdown timers, invented user numbers or reviews, "only today" claims, a hidden price, guilt copy, a pre-ticked upsell. Besides being against Play policy or untrue, sources describe them as lifting trial starts while raising refunds and cancellations.

## What the evidence says (and how strong it is)

Most published numbers come from companies that sell paywall tools. Treat them as direction, not proof.

- **Hard paywall:** RevenueCat's 2026 report gives a median Day-35 conversion of 10.7% for hard paywalls and 2.1% for freemium. (Its text calls this trial-to-paid, its chart download-to-paid.)
- **Selling the outcome before the price:** a talk on paywall tests credits Opal with 7% → 17% trial sign-ups after showing years of life saved. Second-hand, no sample size.
- **Trial timeline:** Blinkist's version is widely reported as +23% conversion and −55% complaints. Second-hand.
- **Day-one cancellation:** the same report says 55.4% of all cancellations of 3-day trials happen on day 0. We offer a 3-day trial, so the welcome screen and the honest timeline target exactly this.
- **No published data found** for hold-to-commit pledges, notification priming or welcome screens. These are judgement calls to test.

## What to test first

Judge every test on **trial start × trial-to-paid**, plus refunds. A paywall can raise trials and lose money.

1. **Yearly plan with a 7-day trial, preselected.** RevenueCat's data: yearly trials convert about 24% at 4 days or fewer, 33% at 5–9 days and 43% at 10–16 days. Weekly trials barely change with length (22% vs 24%). Today only the weekly plan has a trial (3 days), as in your brief. To try it: add a 7-day free-trial offer to the yearly base plan in Play Console and set `{"default_plan": "annual"}` in the RevenueCat offering. No release needed; the timeline adapts.
2. **Button wording and headline:** `cta_trial` and `headline` in the offering metadata (`{days}` and `{hours}` work).
3. **A shorter quiz:** add a second flow in `quiz.ts`; new users are split evenly and the variant is attached to every step event.

## Measuring it

`onboarding_step_viewed` (per step) → `pledge_made` → `notification_permission` → `paywall_viewed` → `trial_reminder_requested` → `trial_started` / `purchase_completed` → `welcome_continued` → `task_completed` on day 1. `exit_offer_viewed` carries what triggered it. If the user measures their real screen time, analytics learns only "measured", never the number or a range.

Sources: [State of Subscription Apps 2026](https://www.revenuecat.com/state-of-subscription-apps/), [RevenueCat on trial length](https://www.revenuecat.com/blog/growth/free-trial-length), [RevenueCat on paywalls](https://www.revenuecat.com/blog/growth/how-top-apps-approach-paywalls/), [RevenueCat on onboarding length](https://www.revenuecat.com/blog/growth/why-your-onboarding-experience-might-be-too-short), [Adapty CRO playbook](https://adapty.io/blog/conversion-formula-cro-playbook-subscription-apps/), [talk summary: 2,995 paywalls](https://sozai.app/transcript/studied-paywalls-what-converts/), [Google Play Subscriptions policy](https://support.google.com/googleplay/android-developer/answer/9900533).
