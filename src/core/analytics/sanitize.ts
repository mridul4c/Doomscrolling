import type { EventParams } from './types';

// Firebase Analytics limits: name 40 chars, [A-Za-z][A-Za-z0-9_]*, 25 params, string value 100 chars.
export const MAX_EVENT_NAME_LENGTH = 40;
export const MAX_PARAMS = 25;
export const MAX_STRING_VALUE_LENGTH = 100;
const NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;

export function isValidEventName(name: string): boolean {
  return name.length <= MAX_EVENT_NAME_LENGTH && NAME_PATTERN.test(name);
}

/** Drops invalid/undefined params, truncates long strings, caps the param count. */
export function sanitizeParams(params: Record<string, unknown> = {}): EventParams {
  const out: EventParams = {};
  for (const [key, value] of Object.entries(params)) {
    if (Object.keys(out).length >= MAX_PARAMS) break;
    if (!isValidEventName(key)) continue;
    if (typeof value === 'string') out[key] = value.slice(0, MAX_STRING_VALUE_LENGTH);
    else if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
    else if (typeof value === 'boolean') out[key] = value;
  }
  return out;
}
