# App store optimisation: the reasoning and the plan

The listing itself is in `store/listing.md`. This file says why it reads the way it does, and what to do after launch.

## What the search results look like

Checked on 30 December 2026, top 10 results on Google Play's website (US; "stop scrolling" also for India). Phone results can differ. **Search volumes are not included:** no reliable Google Play figures were available to us, so the priorities below come from relevance and visible competition. Check them with a keyword tool, or after launch with Play Console's own search-term report.

| Search | Who ranks | How hard it looks | Our use |
|---|---|---|---|
| doomscrolling | Small apps; 7 of 10 show no rating yet | Most open | **Title** |
| stop scrolling | Mostly reel blockers; 6 of 10 show no rating | Open, but people may expect a blocker | Title and brand name ("QuitScroll", "Stop") |
| reduce screen time | StayFree, ScreenZen, Opal; 9 of 10 rated, mostly 4.2 to 4.8 | Hard for a new app. Only 1 title of 10 says "reduce" | Short and full description |
| screen time tracker | StayFree, ActionDash, YourHour | Hard. Only 2 or 3 titles use the exact words | Full description |
| social media detox | Small apps; only 3 of 10 titles use the phrase | Open | Later, as a custom listing |
| dopamine detox | Small apps, nearly all unrated | Open, but a poor fit and close to health claims | Not used |
| block reels | Led by blockers rated 4.0 to 4.7 | Hard | **Not used:** we do not block anything |

"Phone addiction" is left out on purpose. It is a health term, and your brief rules out medical wording.

## Title and short description

Used now:

- **QuitScroll: Stop Doomscrolling** (30 of 30 characters)
- **See what scrolling costs you, then cut screen time with a simple 30-day plan** (76 of 80)

Alternatives that also fit:

| Title | Length | When |
|---|---|---|
| QuitScroll: Reduce Screen Time | 30 | Once you have ratings and want the bigger, harder search |
| QuitScroll: Social Media Detox | 30 | Custom listing for that search |
| QuitScroll: Scroll Less Daily | 29 | If "Stop" brings people who expect a blocker |

| Short description | Length |
|---|---|
| Scroll less with a 30-day plan, one small task a day and a 60-second pause | 74 |
| Turn scrolling time into your time: a personal plan and a screen time tracker | 77 |

## After launch, in this order

Google's listing experiments need a published app. You can run one default graphics experiment, or up to five localized ones, at a time, each with up to 2 variants. Titles are not among the things they can test.

1. **Screenshot order.** Now: cost → win-back → today. Variant: today → pause → cost, for people who want to see the tool first.
2. **Icon.** Now: green on dark. Variant: `icon-512-variant-b.png`. The app itself keeps its icon until you decide.
3. **Short description** (a localized experiment). Test the first alternative above.
4. **Custom listings for searches.** Google allows up to 50, and they can target search keywords. Start with "reduce screen time" and "social media detox", using the titles above and the today screenshot first.

Change one thing at a time and judge it on **trial starts, not installs**. A louder listing can bring more installs and fewer subscribers. Expect slow answers while traffic is low.

## Ratings

Most results for our main searches show no rating yet, so the first few dozen honest ratings should make us stand out.

- **The app does not ask for ratings today.** Google's in-app review prompt fits best right after the day 7 milestone. It needs one new package (`expo-store-review`), so it is your decision.
- Never offer a reward for a rating, and never put a "do you like the app?" question before the prompt. Google's rules are against both.
- Answer every review in the first months. Likely themes: "it doesn't block apps", "it needs a subscription", "how do I cancel".

## Preview video (optional, about 25 seconds)

Only the first 30 seconds play by themselves, without sound. Record the real app, use no hands and no other apps' logos, and upload to YouTube as unlisted with ads off.

| Seconds | On screen | Caption |
|---|---|---|
| 0–4 | The feed stops on one tap | Stop the scroll |
| 4–9 | The years result, red squares | See where your years are going |
| 9–13 | Squares turn green | See what you can win back |
| 13–18 | Today: task marked done, score ring | One small task a day |
| 18–22 | The breathing pause | A pause for every urge |
| 22–25 | Progress chart | Watch the hours add up |

## Checked against Google's rules

- Title within 30 characters, short description within 80, no emoji, no capitals, no price, ranking or "download now".
- Captions take up less than 20% of each screenshot. No phone frames, hands, logos or store badges.
- At least four screenshots of 1080 × 1920 px, which Google asks for before it recommends an app with screenshots.

Sources: [preview assets](https://support.google.com/googleplay/android-developer/answer/9866151), [metadata policy](https://support.google.com/googleplay/android-developer/answer/9898842), [listing best practices](https://support.google.com/googleplay/android-developer/answer/13393723), [listing experiments](https://support.google.com/googleplay/android-developer/answer/12053285), [custom listings](https://support.google.com/googleplay/android-developer/answer/9867158).
