/**
 * Play health-policy guard: the app is a habit/focus tool, never a medical one.
 * Run over every user-facing string in config (see the copy-lint test).
 */
export const BANNED_COPY_PATTERNS: readonly RegExp[] = [
  /\baddict(ion|ed|s|ive)?\b/i,
  /\btreat(ment|ments)\b/i,
  /\btherap(y|ies|ist|eutic)\b/i,
  /\b(cure|cures|cured|curing)\b/i,
  /\bdisorders?\b/i,
  /\bdiagnos(e|es|ed|is|tic)\b/i,
  /\banxi(ety|ous)\b/i,
  /\bdepress(ion|ed|ive)\b/i,
  /\bmental[- ]health\b/i,
  /\bclinical(ly)?\b/i,
  /\bmedical(ly)?\b/i,
  /\bdiseases?\b/i,
  /\bsymptoms?\b/i,
  /\bwithdrawal\b/i,
];

export type CopyViolation = { path: string; text: string; pattern: string };

/** Walks any object/array and checks every string; returns violations with their JSON path. */
export function findCopyViolations(
  value: unknown,
  patterns: readonly RegExp[] = BANNED_COPY_PATTERNS,
  path = '$',
): CopyViolation[] {
  if (typeof value === 'string') {
    return patterns
      .filter((pattern) => pattern.test(value))
      .map((pattern) => ({ path, text: value, pattern: pattern.source }));
  }
  if (Array.isArray(value)) {
    return value.flatMap((item, i) => findCopyViolations(item, patterns, `${path}[${i}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, item]) =>
      findCopyViolations(item, patterns, `${path}.${key}`),
    );
  }
  return [];
}
