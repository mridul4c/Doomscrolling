# Android reminders and settings test (about 15 minutes)

Needs a real Android phone (Android 13+ ideal, also try 12 or older if you have one) with a development build installed.

## 1. Permission
1. Fresh install, finish the quiz. On "Stay on track with gentle reminders" tap **Turn on reminders**. Expect Android's "Allow notifications?" prompt. Allow it.
2. Repeat on a fresh install and choose **Not now**. Later, open **Settings → Reminders**: the switch is off. Turn it on: expect the Android prompt. Deny it twice: expect "Notifications are turned off… Open settings".
3. In Android's system settings, switch notifications on for QuitScroll and come back: the switch should turn on by itself.

## 2. Daily reminders
1. In **Settings → Reminders**, set the task reminder to 2–3 minutes from now only if the range allows it; otherwise wait for the real time. (Ranges: task 05:00–11:30, evening 17:00–22:30.) Use the dev-tools "Next day" button on Today if you want to try other days.
2. Lock the phone and wait. Expect one notification: "Day N: <task title>". Tap it: the app opens on Today.
3. Evening: expect "Evening check-in" at the chosen time. It should not appear if you marked today's task done **and** your screen time is known (tracked or logged).
4. Mark today's task done before the morning time: the morning notification must not arrive.
5. Open the app while a reminder is due: nothing should pop up (the app is already open).
6. Reboot the phone: reminders should still arrive (they are rescheduled by Android).
7. Delivery can be a few minutes late on some phones (Doze, battery savers). That is expected: we use inexact alarms on purpose.

## 3. Free-trial reminder
1. With a Play test purchase (license tester) start a free trial. Google's test trials are short (minutes), so a 24-hour-before reminder usually cannot fire; check the plan instead:
   - in a dev build with the Test Store key, buy the trial and confirm no crash;
   - for a real check, use a trial of 3 days or more and look for "Your free trial ends tomorrow" about 24 hours before the end.
2. Cancel the trial in Google Play: the reminder should not arrive.

## 4. Settings
- **Manage subscription** opens Google Play's subscription page.
- **Restore purchases** on a phone with a subscription says "Purchases restored."
- **Reset plan** → confirm: Today shows day 1 again; quiz answers and subscription are untouched.
- **Delete all my data** → confirm: you land back at the start of the quiz, the app has forgotten your answers, and your subscription still works (the paywall is skipped if it is active). Reminders should stop.
- **Privacy Policy / Terms of Use** open (placeholder text until M8). **Contact us** opens your email app.

## Report back
Phone model, Android version, which steps failed, and how late any notification arrived.
