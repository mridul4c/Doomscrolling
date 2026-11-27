/** Test helpers: WCAG contrast. Test-only: never import from app code. */
import type { Theme } from './theme';

/** WCAG 2.x relative luminance and contrast ratio for #RRGGBB colours. */
export function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export const contrast = (a: string, b: string): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

/** Checks every text/background pair the app uses. Also run for the product theme (see product tests). */
export function expectReadableTheme(theme: Theme) {
  const { colors } = theme;
  for (const bg of ['bg', 'surface', 'surfaceRaised'] as const) {
    for (const fg of ['text', 'textMuted', 'accent', 'danger', 'warning'] as const) {
      expect({ fg, bg, ok: contrast(colors[fg], colors[bg]) >= 4.5 }).toEqual({ fg, bg, ok: true });
    }
  }
  expect(contrast(colors.textOnAccent, colors.accent)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(colors.text, colors.bg)).toBeGreaterThanOrEqual(7);
  expect(contrast(colors.textMuted, colors.bg)).toBeGreaterThanOrEqual(7);
}
