/** The screen right after the first purchase or trial start. */
export const welcomeCopy = {
  title: "You're in. Day 1 starts now.",
  trial: {
    title: 'Free until {date}',
    on: "We'll remind you the day before.",
    off: 'Cancel any time in Google Play.',
  },
  active: { title: 'Your plan is active', body: 'Manage it any time in Settings.' },
  task: { title: "Today's task" },
  urge: {
    title: 'When the urge hits',
    body: 'Tap “I want to scroll” and take a 60-second pause first.',
  },
  cta: 'Start day 1',
} as const;
