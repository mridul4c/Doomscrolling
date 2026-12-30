/** Result, win-back and plan-preview copy. `{placeholders}` are filled by the screens. */
export const spanUnits = {
  yearOne: 'year',
  yearMany: 'years',
  dayOne: 'day',
  dayMany: 'days',
} as const;

export const resultCopy = {
  lead: "At this rate, you'll spend",
  tail: 'of your remaining life on your phone.',
  perYear: "That's {days} days every year.",
  gridLabel: 'Each square is one year you have ahead.',
  gridA11y: 'About {total} years ahead of you, with {value} {unit} of them going to your phone.',
  finePrint: 'An estimate from your answers and an 80-year life expectancy.',
  cta: 'Show me how to win it back',
  share: 'Share my number',
} as const;

/** The other half of the result. Always conditional: it is the user's goal, not a promise. */
export const winBackCopy = {
  lead: 'You can win back',
  tail: 'if you reach your goal of {goal} h a day and keep it.',
  perYear: "That's {days} days a year, enough to {equivalent}.",
  legendBack: 'Yours again',
  legendPhone: 'Still on your phone',
  gridA11y:
    'The same years, now with {value} {unit} won back from your phone if you reach your goal.',
  cta: 'See my plan',
} as const;

export const planPreviewCopy = {
  headline: 'From {from} h to {to} h a day by {date}',
  perWeek: "That's {hours} back every week.",
  builtFor: 'Built for you',
  hoursUnitOne: 'hour',
  hoursUnitMany: 'hours',
  dayLabel: 'Day {day}',
  more: '{count} more days, matched to your answers',
  chartToday: 'Today · {hours} h',
  chartDay30: '{date} · {hours} h',
  chartLabel: 'Your daily target, falling from {from} hours to {to} hours over 30 days.',
  cta: "I'm in",
} as const;
