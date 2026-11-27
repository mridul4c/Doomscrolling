/** Result and plan-preview copy. `{placeholders}` are filled by the screens. */
export const resultCopy = {
  lead: "At this rate, you'll spend",
  unitOne: 'year',
  unitMany: 'years',
  tail: 'of your remaining life on your phone.',
  perYear: "That's {days} days every year.",
  perGoal: "That's enough time every year to {equivalent}.",
  finePrint: 'An estimate from your answers and an 80-year life expectancy.',
  cta: 'Show me how to win it back',
} as const;

export const planPreviewCopy = {
  headline: 'Your 30-day plan to win back {hours} a week',
  hoursUnitOne: 'hour',
  hoursUnitMany: 'hours',
  dayLabel: 'Day {day}',
  chartToday: 'Today · {hours}h',
  chartDay30: 'Day 30 · {hours}h',
  chartLabel: 'Projected daily screen time, falling from {from} hours to {to} hours over 30 days.',
  cta: 'Continue',
} as const;
