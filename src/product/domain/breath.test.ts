import { BREATH } from '../config/calc';
import { BREATH_CYCLE_MS, breathPhase } from './breath';

describe('breathPhase', () => {
  it('moves through in, hold and out, then repeats', () => {
    expect(breathPhase(0)).toEqual({ phase: 'in', cycle: 0 });
    expect(breathPhase(BREATH.inhaleMs - 1)).toEqual({ phase: 'in', cycle: 0 });
    expect(breathPhase(BREATH.inhaleMs)).toEqual({ phase: 'hold', cycle: 0 });
    expect(breathPhase(BREATH.inhaleMs + BREATH.holdMs)).toEqual({ phase: 'out', cycle: 0 });
    expect(breathPhase(BREATH_CYCLE_MS - 1)).toEqual({ phase: 'out', cycle: 0 });
    expect(breathPhase(BREATH_CYCLE_MS)).toEqual({ phase: 'in', cycle: 1 });
  });

  it('fits six whole cycles in 60 seconds', () => {
    expect(60_000 / BREATH_CYCLE_MS).toBe(6);
  });

  it('treats negative time as the start', () => {
    expect(breathPhase(-50)).toEqual({ phase: 'in', cycle: 0 });
  });
});
