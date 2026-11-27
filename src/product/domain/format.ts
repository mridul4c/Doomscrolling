import { formatDecimal } from './calc';

/** 45 → "45 min", 80 → "1 h 20 min", 120 → "2 h". */
export function formatMinutes(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** 3.6 → "3.6 h". */
export function formatHoursShort(hours: number): string {
  return `${formatDecimal(Math.max(0, hours))} h`;
}

/** 168 → "2h 48m", 45 → "45m", 120 → "2h". For tight spaces. */
export function formatMinutesCompact(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
