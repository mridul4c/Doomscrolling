import { getCalendars } from 'expo-localization';

/** Whether the phone shows 24-hour clocks (falls back to 12-hour if it cannot tell). */
export function uses24HourClock(): boolean {
  try {
    return getCalendars()[0]?.uses24hourClock === true;
  } catch {
    return false;
  }
}
