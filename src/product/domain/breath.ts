import { BREATH } from '../config/calc';

export type BreathPhase = 'in' | 'hold' | 'out';

export const BREATH_CYCLE_MS = BREATH.inhaleMs + BREATH.holdMs + BREATH.exhaleMs;

/** Which part of the breathing cycle `elapsedMs` falls in. */
export function breathPhase(elapsedMs: number): { phase: BreathPhase; cycle: number } {
  const t = Math.max(0, elapsedMs);
  const cycle = Math.floor(t / BREATH_CYCLE_MS);
  const within = t - cycle * BREATH_CYCLE_MS;
  if (within < BREATH.inhaleMs) return { phase: 'in', cycle };
  if (within < BREATH.inhaleMs + BREATH.holdMs) return { phase: 'hold', cycle };
  return { phase: 'out', cycle };
}
