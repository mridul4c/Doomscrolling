/** Copy for the product's own onboarding screens. `{placeholders}` are filled by the screens. */
export const hookCopy = {
  title: 'Your feed never ends. Your time does.',
  body: 'Answer 9 quick questions. See what scrolling costs you, and get a plan to win it back.',
  cta: 'Stop the scroll',
  stopped: "Nice. That's the hard part.",
} as const;

export const methodCopy = [
  { icon: 'task', title: 'One small task a day', body: 'Matched to your answers.' },
  { icon: 'pause', title: 'A 60-second pause', body: 'For the moment the urge hits.' },
  { icon: 'chart', title: 'Your hours, won back', body: 'A daily score, a streak, real numbers.' },
] as const;

export const reminderPreviewCopy = {
  app: 'QuitScroll',
  a11y: 'Example reminder: {title}',
} as const;
