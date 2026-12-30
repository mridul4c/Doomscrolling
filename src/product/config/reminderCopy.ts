/** What the notifications say. Short, calm, no pressure and no health claims. */
export const reminderCopy = {
  morning: {
    title: 'Day {day}: {task}',
    body: 'Your task for today is ready. It takes just a couple of minutes.',
  },
  evening: {
    title: 'Evening check-in',
    body: 'How did today go? Mark your task and see your score.',
  },
  /** After the quiz, before starting. No discount, no pressure. */
  start: {
    title: 'Your 30-day plan is ready',
    body: 'Day 1: {task}. Start whenever you are.',
  },
  trial: {
    title: 'Your free trial ends tomorrow',
    body: 'Your plan renews automatically after that. You can cancel any time in Google Play.',
  },
  /** Offered on Today during a free trial when notifications are off. */
  trialPrompt: {
    title: 'Get a reminder before your trial ends',
    body: 'We send one notification the day before, so you can decide in your own time.',
    action: 'Remind me',
    dismiss: 'No thanks',
  },
} as const;
