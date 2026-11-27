/** Copy for the share cards and their share screens. `{placeholders}` are filled in code. */
export const shareCopy = {
  result: {
    lead: "At this rate, I'll spend",
    unitOne: 'year',
    unitMany: 'years',
    tail: 'of my remaining life on my phone.',
    perYear: '{days} days every year',
    finePrint: 'An estimate from self-reported screen time.',
    cta: 'How many years are yours?',
  },
  milestone: {
    eyebrow: 'Day {day} of 30',
    lead: 'I won back',
    unitOne: 'hour',
    unitMany: 'hours',
    tails: {
      7: 'in my first week.',
      14: 'in two weeks.',
      30: 'this month.',
    },
    streak: '{days}-day streak',
    cta: 'Win your time back.',
  },
  screen: {
    resultTitle: 'Share your number',
    milestoneTitle: 'Share your win',
    share: 'Share',
    story: 'Story',
    square: 'Square',
    error: "Couldn't create the image. Please try again.",
    unavailable: "Sharing isn't available on this device.",
    dialogTitle: 'Share your result',
    milestoneDialogTitle: 'Share your milestone',
    resultPreview:
      'Preview of your share card showing how many years you would spend on your phone.',
    milestonePreview: 'Preview of your milestone card showing the hours you won back.',
    continue: 'Continue',
    close: 'Close',
  },
} as const;
