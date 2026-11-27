import { isClockTime, minutesToClock, clockToMinutes, type ClockTime } from '@/core/time';
import type { KeyValueStore } from '@/core/storage';

import { REMINDER_DEFAULTS, REMINDER_RANGES } from '../config/reminders';
import type { ReminderPrefs } from '../domain/reminders';

const KEY = 'reminders:prefs';

export function clampReminderTime(which: 'morning' | 'evening', time: ClockTime): ClockTime {
  const { min, max } = REMINDER_RANGES[which];
  const minutes = Math.min(
    clockToMinutes(max),
    Math.max(clockToMinutes(min), clockToMinutes(time)),
  );
  return minutesToClock(minutes);
}

/** Reads saved preferences; anything missing or corrupt falls back to the defaults. */
export function loadReminderPrefs(kv: KeyValueStore): ReminderPrefs {
  try {
    const raw = JSON.parse(kv.get(KEY) ?? 'null') as Partial<ReminderPrefs> | null;
    return {
      enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : REMINDER_DEFAULTS.enabled,
      morning: clampReminderTime(
        'morning',
        isClockTime(raw?.morning) ? raw.morning : REMINDER_DEFAULTS.morning,
      ),
      evening: clampReminderTime(
        'evening',
        isClockTime(raw?.evening) ? raw.evening : REMINDER_DEFAULTS.evening,
      ),
    };
  } catch {
    return { ...REMINDER_DEFAULTS };
  }
}

export function saveReminderPrefs(kv: KeyValueStore, prefs: ReminderPrefs): void {
  kv.set(KEY, JSON.stringify(prefs));
}
