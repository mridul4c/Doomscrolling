# Android screen-time test (about 10 minutes)

Needs a real Android phone with a development build installed (`eas build --profile development --platform android`). Emulators report little or no usage.

## 1. Permission flow
1. Fresh install, start the quiz. On the screen-time question tap **Check my real number**.
2. Expect our explainer first (what is read, stays on the phone). Tap **Open settings**.
3. Expect Android's "Usage access" list focused on QuitScroll. Switch it on, press back.
4. Expect the explainer to close and the slider to jump to your 7-day average, with "Measured from your last 7 days."
5. Repeat on another fresh install, but this time come back without switching it on: expect "It's still off" with **Try again** and **Not now**.
6. Tap **Not now**: the slider keeps your estimate and a note says why.

## 2. Accuracy
1. Open Digital Wellbeing (Settings → Digital Wellbeing & parental controls) and note yesterday's screen time and the Instagram / YouTube numbers.
2. Finish the quiz and the paywall (test purchase), then open **Progress**.
3. Expect today's total close to Digital Wellbeing's. It can read a little lower: the home screen, QuitScroll and System UI are left out.
4. Per-app rows should be within a few minutes of Digital Wellbeing's.

## 3. Behaviour
- Open Instagram for 2 minutes, return to QuitScroll within a minute: Today's number should rise.
- Switch access off in Settings, return to the app: the "Track your screen time automatically" card should come back (unless you pressed **Not now** before).
- Lock the screen for a while with an app open, then unlock: no huge jump in today's total.
- Reboot, open the app: today's total should still be sensible.
- On a Samsung, Xiaomi or OnePlus phone, check the **Open settings** button lands on the Usage access list (or the general list).

## Report back
Phone model, Android version, and what Digital Wellbeing said versus what QuitScroll showed.
