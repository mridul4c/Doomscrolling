import { createTheme } from './theme';
import { contrast, expectReadableTheme } from './contrastCheck';

describe('contrast (WCAG AA is 4.5:1 for text)', () => {
  it('computes the standard reference values', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
    expect(contrast('#777777', '#FFFFFF')).toBeCloseTo(4.48, 1);
  });

  it('every text and background pair of the default theme is readable', () => {
    expectReadableTheme(createTheme());
  });
});
