/** Copy for screen-time tracking: the permission explainer, quiz notes and the cards in the app. */
export const usageCopy = {
  explainer: {
    title: 'See your real screen time',
    intro: 'QuitScroll can read how long each app is open, so your numbers are real, not guesses.',
    points: [
      'What we read: which apps you use and for how long.',
      'It stays on your phone. We never send it anywhere.',
      'Android asks you to switch it on: find QuitScroll in the list and turn on access.',
    ],
    open: 'Open settings',
    notNow: 'Not now, I’ll log it myself',
    waitingTitle: 'Turn on access, then come back',
    waitingBody: 'In the list, tap QuitScroll and switch on usage access.',
    waitingCancel: 'Cancel',
    deniedTitle: 'It’s still off',
    deniedBody:
      'No problem: you can log your screen time by hand each day, or try switching it on again.',
    retry: 'Try again',
  },
  measure: {
    done: 'Measured from your last 7 days.',
    notEnoughData: 'Not enough history on this phone yet, so keep your estimate.',
    denied: 'Usage access is off, so keep your estimate.',
    failed: 'We couldn’t read your usage. Keep your estimate or try again.',
  },
  todayCard: {
    title: 'Track your screen time automatically',
    body: 'Skip the daily check-in. Your numbers stay on your phone.',
    turnOn: 'Turn on',
    later: 'Not now',
    trackedNote: 'Tracked automatically',
  },
  apps: {
    heading: 'Your apps, last 7 days',
    perDay: '{hours} / day',
    total: '{hours} total',
    empty: 'Turn on automatic tracking to see time per app.',
    note: 'Instagram, YouTube, TikTok, X and Reddit are tracked per app. Everything else counts toward your daily total.',
  },
} as const;
