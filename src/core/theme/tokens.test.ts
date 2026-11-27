import { colors, typography } from './tokens';
import { createTheme } from './theme';

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('theme tokens', () => {
  it('meets WCAG AA contrast for text pairs', () => {
    expect(contrast(colors.text, colors.bg)).toBeGreaterThanOrEqual(7);
    expect(contrast(colors.textMuted, colors.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.textMuted, colors.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.accent, colors.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(colors.textOnAccent, colors.accent)).toBeGreaterThanOrEqual(7);
  });

  it('gives every type variant a line height larger than its font size', () => {
    for (const style of Object.values(typography)) {
      expect(style.lineHeight).toBeGreaterThan(style.fontSize);
    }
  });

  it('applies product overrides without touching other tokens', () => {
    const theme = createTheme({
      colors: { accent: '#FFFFFF' },
      fontFamilies: { extrabold: 'Custom_800' },
    });
    expect(theme.colors.accent).toBe('#FFFFFF');
    expect(theme.colors.bg).toBe(colors.bg);
    expect(theme.text.display.fontFamily).toBe('Custom_800');
    expect(theme.text.body.fontFamily).toBe('System');
  });
});
