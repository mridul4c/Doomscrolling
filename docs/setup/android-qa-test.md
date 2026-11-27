# Android QA script (about 30 minutes)

Run on a development or preview build (so the developer tools are available), ideally on two different phones. Tick each line; write down phone model, Android version and what went wrong.

## 1. Small phone and big text

1. If you have a small phone (about 5" or under 360 dp wide), run the whole quiz on it. **Every quiz screen should fit without scrolling on a 5.5" phone.** On smaller phones some steps scroll, but the button must stay in view at the bottom and every answer must be reachable.
2. Settings → Display → **Font size** (and **Display size**) to the largest. Reopen QuitScroll and walk through: quiz, paywall, Today, Plan, Progress, Settings, the pause exercise. Nothing may be cut off with no way to reach it, and no button may become unreadable.
3. Put the settings back.

## 2. TalkBack

1. Turn on TalkBack (Settings → Accessibility).
2. Swipe through the quiz: every option and button is read aloud with a sensible name; selected options say "selected".
3. On Today: the score ring reads out the score, the task reads as a heading plus text, "Mark as done" and "I want to scroll" are buttons.
4. In the pause exercise: the phase changes (breathe in / out) are announced.
5. In Settings: the switches say what they control and whether they are on.
6. Turn TalkBack off.

## 3. Offline and flaky network

1. **Airplane mode on**, fresh install: the quiz and the result must work. At the paywall expect "We couldn't load the plans" with a **Try again** button, not a blank screen.
2. Airplane mode off, tap Try again: plans appear.
3. Subscribed phone, airplane mode on, kill and reopen: the app opens normally (cached subscription). **Restore purchases** in Settings says it couldn't reach Google Play.
4. **Contact us** on a phone with no email app (or with the app disabled) shows "No email app found".

## 4. Interruptions

- Rotate the phone: the app stays portrait.
- Press Home mid-quiz, wait a minute, return: you are on the same step.
- In the pause exercise, press Home for 20 seconds and return: the timer used real time, the exercise ends sensibly.
- Kill the app from recents mid-quiz and reopen: you resume where you left off. Kill it on the paywall: you return to the paywall.
- Receive a phone call in the middle of the quiz: nothing breaks.
- Low-memory behaviour: open several heavy apps, return to QuitScroll: it recovers (may restart on Today).
- Back button: on the first quiz step it closes the app; on later steps it goes back; on the paywall it shows the exit offer once; on Today it leaves the app. Predictive-back gestures are off by design.

## 5. Time

- Set the phone date forward one day (Settings → Date & time, turn off automatic): Today shows day 2 and a new task. Set it back: the app does not crash (it stays on day 1). Turn automatic time back on.
- Change time zone to a far one and back: the day does not skip or repeat.

## 6. Crashlytics (needs the Firebase build)

Use a development build made with `google-services.json`, and make sure **Settings → Privacy → Share usage and crash data** is on.

1. Today → scroll to **Developer tools** → **Send a test error**. In the Firebase console (Crashlytics → Issues) a *non-fatal* "QuitScroll test error (handled)" appears within a few minutes.
2. Tap **Trigger a test crash**. The app closes after a moment. Reopen it. A *fatal* "QuitScroll test crash (unhandled)" appears in Crashlytics after the next launch (up to about 5 minutes).
3. Switch the privacy toggle **off**, repeat step 1: nothing new should arrive.

## 7. Something unexpected

There is no sure way to force the "Something went wrong" screen in a normal build. If you ever see it, send the time and what you were doing: the error was reported to Crashlytics automatically (if crash data was on).

## Report back

Phone model, Android version, and any step that failed, with a screenshot if it helps.
