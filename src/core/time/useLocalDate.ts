import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { msUntilNextLocalMidnight, toLocalDate, type LocalDate } from './dates';

/**
 * Today's local date, kept current: it changes at local midnight while the app is open and
 * re-checks when the app returns to the foreground (the timer may not run in the background).
 */
export function useLocalDate(now: () => Date = () => new Date()): LocalDate {
  const [date, setDate] = useState<LocalDate>(() => toLocalDate(now()));

  // If the clock source itself changes (dev time travel), take its date straight away.
  const [source, setSource] = useState(() => now);
  if (source !== now) {
    setSource(() => now);
    setDate(toLocalDate(now()));
  }

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const sync = () => setDate(toLocalDate(now()));
    const schedule = () => {
      clearTimeout(timer);
      // A little after midnight so the new day is definitely the new date.
      timer = setTimeout(
        () => {
          sync();
          schedule();
        },
        msUntilNextLocalMidnight(now()) + 250,
      );
    };
    schedule();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        sync();
        schedule();
      }
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [now]);

  return date;
}
